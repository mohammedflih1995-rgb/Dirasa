import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  deleteField,
} from 'firebase/firestore';
import { db, auth, ensureAuth } from '../firebase';
import { UserAccount, RealFriend, RealFriendRequest, RealStudyGroup, ScheduleSlot } from '../types';
import { generateFreshStudentId, normalizeStudentId } from '../utils/studentIdHelper';

export type { RealFriend, RealFriendRequest, RealStudyGroup, ScheduleSlot };

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function isPermissionError(error: unknown): boolean {
  const code = (error as any)?.code;
  const msg = error instanceof Error ? error.message : String(error || '');
  return (
    code === 'permission-denied' ||
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('permission-denied')
  );
}

function reportFirestoreIssue(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  label: string
) {
  if (isPermissionError(error)) {
    handleFirestoreError(error, operationType, path);
  }
  console.warn(label, error);
}

export interface FirestoreStudentProfile {
  ownerUid?: string;
  studentId: string;
  name: string;
  username: string;
  academicYear?: string;
  stream: string;
  techBranch?: string | null;
  wilaya?: string;
  targetGrade?: string;
  bio?: string;
  updatedAt: any;
}

function normalizeUsername(username: string | undefined | null): string {
  const cleaned = (username || '@taleb').trim().toLowerCase();
  return cleaned.startsWith('@') ? cleaned : `@${cleaned}`;
}

export function getPairDocId(uid1: string, uid2: string): string {
  const sorted = [uid1.trim(), uid2.trim()].sort();
  return `${sorted[0]}_${sorted[1]}`;
}

// Serialize student profile syncs to avoid concurrent collision/race on startup
let profileSyncChain: Promise<string | null> = Promise.resolve(null);
let lastSyncedProfileFingerprint: string | null = null;
let lastSyncedStudentId: string | null = null;

/**
 * 1. Synchronize student profile to Firestore.
 * Splits public discovery fields (`students/{studentId}`) from private PII (`students/{studentId}/private/profile`).
 * Verifies studentId uniqueness with getDoc and regenerates an 8-char random suffix on collision.
 * Deduplicates identical payloads to prevent redundant Firestore writes.
 */
export function syncStudentProfile(
  account: UserAccount,
  options?: { force?: boolean }
): Promise<string | null> {
  const runSync = async (): Promise<string | null> => {
    const user = await ensureAuth();
    if (!user) return null;

    const targetYear = account.academicYear || '3as_bac';
    let candidateId = normalizeStudentId(account.studentId, targetYear);

    const payloadFingerprint = JSON.stringify({
      uid: user.uid,
      studentId: candidateId,
      name: (account.name || 'طالب متفوق').trim().slice(0, 100) || 'طالب متفوق',
      username: normalizeUsername(account.username).slice(0, 60),
      academicYear: targetYear.slice(0, 30) || '3as_bac',
      stream: (account.stream || 'scientific').slice(0, 40) || 'scientific',
      techBranch: account.techBranch ? String(account.techBranch).slice(0, 40) : null,
      email: user.email ? user.email.slice(0, 160) : null,
      wilaya: (account.wilaya || 'الجزائر العاصمة').slice(0, 80),
      targetGrade: (account.targetGrade || '17.50').slice(0, 20),
      bio: (account.bio || '').slice(0, 500),
      note: (account.note || '').slice(0, 500),
    });

    if (!options?.force && lastSyncedProfileFingerprint === payloadFingerprint && lastSyncedStudentId) {
      return lastSyncedStudentId;
    }

    try {
      for (let attempt = 0; attempt < 8; attempt++) {
        const studentRef = doc(db, 'students', candidateId);
        const snap = await getDoc(studentRef);
        if (!snap.exists() || snap.data()?.ownerUid === user.uid) {
          break;
        }
        candidateId = generateFreshStudentId(targetYear);
      }

      const studentRef = doc(db, 'students', candidateId);
      await setDoc(
        studentRef,
        {
          ownerUid: user.uid,
          studentId: candidateId,
          name: (account.name || 'طالب متفوق').trim().slice(0, 100) || 'طالب متفوق',
          username: normalizeUsername(account.username).slice(0, 60),
          academicYear: targetYear.slice(0, 30) || '3as_bac',
          stream: (account.stream || 'scientific').slice(0, 40) || 'scientific',
          techBranch: account.techBranch ? String(account.techBranch).slice(0, 40) : null,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      const privateRef = doc(db, 'students', candidateId, 'private', 'profile');
      await setDoc(
        privateRef,
        {
          ownerUid: user.uid,
          email: user.email ? user.email.slice(0, 160) : null,
          wilaya: (account.wilaya || 'الجزائر العاصمة').slice(0, 80),
          targetGrade: (account.targetGrade || '17.50').slice(0, 20),
          bio: (account.bio || '').slice(0, 500),
          note: (account.note || '').slice(0, 500),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      lastSyncedProfileFingerprint = payloadFingerprint;
      lastSyncedStudentId = candidateId;
      return candidateId;
    } catch (error) {
      reportFirestoreIssue(
        error,
        OperationType.WRITE,
        `students/${candidateId}`,
        'Error syncing student profile to Firestore:'
      );
      return null;
    }
  };

  const next = profileSyncChain.then(runSync, runSync);
  profileSyncChain = next.catch(() => null);
  return next;
}

/**
 * 2. Search for a REAL student by ID or Username in Firestore.
 * Uses limit(20) on all list queries and skips legacy docs lacking ownerUid.
 */
export async function searchRealStudent(
  identifier: string
): Promise<FirestoreStudentProfile | null> {
  const trimmed = identifier.trim();
  if (!trimmed) return null;

  const user = await ensureAuth();
  if (!user) return null;

  try {
    // 1) Direct lookup by Document ID (studentId)
    const upperId = trimmed.toUpperCase();
    if (/^[a-zA-Z0-9_\-]+$/.test(upperId)) {
      const directDoc = await getDoc(doc(db, 'students', upperId));
      if (directDoc.exists() && directDoc.data()?.ownerUid) {
        return directDoc.data() as FirestoreStudentProfile;
      }
    }

    // 2) Query by studentId field
    const qId = query(collection(db, 'students'), where('studentId', '==', upperId), limit(20));
    const snapId = await getDocs(qId);
    const idMatch = snapId.docs.find((d) => Boolean(d.data()?.ownerUid));
    if (idMatch) {
      return idMatch.data() as FirestoreStudentProfile;
    }

    // 3) Query by username field
    let searchUser = trimmed.toLowerCase();
    if (!searchUser.startsWith('@')) {
      searchUser = `@${searchUser}`;
    }
    const qUser = query(collection(db, 'students'), where('username', '==', searchUser), limit(20));
    const snapUser = await getDocs(qUser);
    const userMatch = snapUser.docs.find((d) => Boolean(d.data()?.ownerUid));
    if (userMatch) {
      return userMatch.data() as FirestoreStudentProfile;
    }

    // Also check username without @
    const qUserClean = query(
      collection(db, 'students'),
      where('username', '==', searchUser.replace('@', '')),
      limit(20)
    );
    const snapUserClean = await getDocs(qUserClean);
    const cleanMatch = snapUserClean.docs.find((d) => Boolean(d.data()?.ownerUid));
    if (cleanMatch) {
      return cleanMatch.data() as FirestoreStudentProfile;
    }

    return null;
  } catch (error) {
    reportFirestoreIssue(error, OperationType.GET, 'students', 'Error searching real student:');
    return null;
  }
}

/**
 * 3. Send a Real Friend Request using deterministic pairId (`uid1_uid2` sorted).
 */
export async function sendRealFriendRequest(
  sender: UserAccount,
  receiver: FirestoreStudentProfile
): Promise<{ success: boolean; message: string }> {
  const user = await ensureAuth();
  if (!user) {
    return { success: false, message: 'تعذّر التحقق من هويتك، أعد تحميل الصفحة.' };
  }

  try {
    const senderUid = user.uid;
    const receiverUid = receiver.ownerUid?.trim();

    if (!receiverUid) {
      return {
        success: false,
        message: 'حساب هذا الزميل قديم ولم تُحدّث هويته بعد، اطلب منه فتح التطبيق وتحديث الصفحة.',
      };
    }

    if (senderUid === receiverUid) {
      return { success: false, message: 'لا يمكنك إرسال طلب صداقة لنفسك.' };
    }

    const reqId = getPairDocId(senderUid, receiverUid);
    const participantUids = [senderUid, receiverUid].sort();
    const reqRef = doc(db, 'friendRequests', reqId);
    const existing = await getDoc(reqRef);

    if (existing.exists()) {
      const data = existing.data();
      if (data.status === 'accepted') {
        return { success: false, message: 'أنتم أصدقاء بالفعل!' };
      }
      if (data.status === 'pending') {
        if (data.senderUid === senderUid) {
          return { success: false, message: 'طلب الصداقة تم إرساله مسبقاً وهو قيد الانتظار.' };
        }
        if (data.receiverUid === senderUid) {
          await updateDoc(reqRef, {
            status: 'accepted',
            updatedAt: serverTimestamp(),
          });
          return { success: true, message: 'تم قبول طلب الصداقة المتبادل بنجاح! أنتم أصدقاء الآن.' };
        }
      }
      if (data.status === 'declined') {
        await deleteDoc(reqRef);
      }
    }

    let senderId = normalizeStudentId(sender.studentId, sender.academicYear || '3as_bac').slice(0, 64);
    const senderSnap = await getDoc(doc(db, 'students', senderId));
    if (!senderSnap.exists() || senderSnap.data()?.ownerUid !== senderUid) {
      const syncedId = await syncStudentProfile({ ...sender, studentId: senderId });
      if (!syncedId) {
        return { success: false, message: 'تعذر التحقق من ملفك الطلابي، يرجى إعادة المحاولة.' };
      }
      senderId = syncedId.slice(0, 64);
    }

    const receiverId = (receiver.studentId || '').toUpperCase().trim().slice(0, 64);
    if (!receiverId) {
      return { success: false, message: 'معرف الطالب المستقبِل غير صالح.' };
    }

    await setDoc(reqRef, {
      id: reqId,
      senderUid,
      receiverUid,
      participantUids,
      senderId,
      senderUsername: normalizeUsername(sender.username).slice(0, 60),
      senderName: (sender.name || 'طالب متفوق').trim().slice(0, 100) || 'طالب متفوق',
      senderStream: (sender.stream || 'scientific').trim().slice(0, 40) || 'scientific',
      receiverId,
      receiverUsername: normalizeUsername(receiver.username).slice(0, 60),
      receiverName: (receiver.name || 'طالب متفوق').trim().slice(0, 100) || 'طالب متفوق',
      receiverStream: (receiver.stream || 'scientific').trim().slice(0, 40) || 'scientific',
      status: 'pending',
      date: new Date()
        .toLocaleDateString('ar-DZ', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
        .slice(0, 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      success: true,
      message: `تم إرسال طلب الصداقة بنجاح إلى [${receiver.name}] (${receiver.studentId}). سيصله إشعار فوري!`,
    };
  } catch (error: any) {
    reportFirestoreIssue(
      error,
      OperationType.WRITE,
      'friendRequests',
      'Error sending friend request:'
    );
    return { success: false, message: error?.message || 'تعذر إرسال طلب الصداقة.' };
  }
}

/**
 * 4. Accept or Decline a Friend Request.
 * Only receiverUid updates ['status', 'updatedAt'] — no cross-user profile writes.
 */
export async function respondToRealFriendRequest(
  request: RealFriendRequest,
  action: 'accepted' | 'declined',
  _currentAccount?: UserAccount
): Promise<void> {
  const user = await ensureAuth();
  if (!user) return;

  try {
    const reqRef = doc(db, 'friendRequests', request.id);
    await updateDoc(reqRef, {
      status: action,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.UPDATE,
      `friendRequests/${request.id}`,
      'Error responding to friend request:'
    );
  }
}

/**
 * 5. Remove a friend or cancel friendship by deleting the deterministic friendRequests pair doc.
 */
export async function removeFriendFromDb(friendUid: string): Promise<void> {
  const user = await ensureAuth();
  if (!user || !friendUid) return;

  const pairId = getPairDocId(user.uid, friendUid);
  try {
    await deleteDoc(doc(db, 'friendRequests', pairId));
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.DELETE,
      `friendRequests/${pairId}`,
      'Error removing friend:'
    );
  }
}

/**
 * 6. Realtime Bi-directional Listener for Friend Requests scoped by participantUids.
 */
export function subscribeToFriendRequests(
  _studentId: string,
  onUpdate: (data: {
    incoming: RealFriendRequest[];
    outgoing: RealFriendRequest[];
    newAcceptedNotification?: RealFriendRequest | null;
  }) => void
): () => void {
  let disposed = false;
  let unsub: (() => void) | null = null;
  const prevOutgoingStatuses = new Map<string, string>();

  ensureAuth().then((user) => {
    if (disposed || !user) return;

    const qReqs = query(
      collection(db, 'friendRequests'),
      where('participantUids', 'array-contains', user.uid)
    );

    unsub = onSnapshot(
      qReqs,
      (snapshot) => {
        const incomingList: RealFriendRequest[] = [];
        const outgoingList: RealFriendRequest[] = [];
        let newlyAccepted: RealFriendRequest | null = null;

        for (const d of snapshot.docs) {
          const data = d.data();
          if (data.receiverUid === user.uid) {
            incomingList.push({
              id: d.id,
              senderUid: data.senderUid,
              receiverUid: data.receiverUid,
              senderId: data.senderId,
              senderUsername: data.senderUsername,
              senderName: data.senderName,
              senderStream: data.senderStream,
              receiverId: data.receiverId,
              receiverUsername: data.receiverUsername,
              receiverName: data.receiverName,
              receiverStream: data.receiverStream,
              username: data.senderUsername || '',
              name: data.senderName || 'طالب',
              studentId: data.senderId,
              direction: 'received',
              status: data.status,
              date: data.date || 'الآن',
              updatedAt: data.updatedAt
                ? new Date(data.updatedAt?.toMillis?.() || Date.now()).toISOString()
                : undefined,
            });
          } else if (data.senderUid === user.uid) {
            const prevStatus = prevOutgoingStatuses.get(d.id);
            const item: RealFriendRequest = {
              id: d.id,
              senderUid: data.senderUid,
              receiverUid: data.receiverUid,
              senderId: data.senderId,
              senderUsername: data.senderUsername,
              senderName: data.senderName,
              senderStream: data.senderStream,
              receiverId: data.receiverId,
              receiverUsername: data.receiverUsername,
              receiverName: data.receiverName,
              receiverStream: data.receiverStream,
              username: data.receiverUsername || '',
              name: data.receiverName || 'طالب',
              studentId: data.receiverId,
              direction: 'sent',
              status: data.status,
              date: data.date || 'الآن',
              updatedAt: data.updatedAt
                ? new Date(data.updatedAt?.toMillis?.() || Date.now()).toISOString()
                : undefined,
            };
            if (prevStatus === 'pending' && data.status === 'accepted') {
              newlyAccepted = item;
            }
            prevOutgoingStatuses.set(d.id, data.status);
            outgoingList.push(item);
          }
        }

        onUpdate({
          incoming: incomingList,
          outgoing: outgoingList,
          newAcceptedNotification: newlyAccepted,
        });
      },
      (err) =>
        reportFirestoreIssue(
          err,
          OperationType.LIST,
          'friendRequests',
          'Friend requests listener error:'
        )
    );
  });

  return () => {
    disposed = true;
    if (unsub) unsub();
  };
}

/**
 * 7. Realtime Friends List Listener derived strictly from accepted friendRequests.
 */
export function subscribeToFriendsList(
  _studentId: string,
  callback: (friends: RealFriend[]) => void
): () => void {
  let disposed = false;
  let unsub: (() => void) | null = null;

  ensureAuth().then((user) => {
    if (disposed) return;
    if (!user) {
      callback([]);
      return;
    }

    const qAccepted = query(
      collection(db, 'friendRequests'),
      where('participantUids', 'array-contains', user.uid),
      where('status', '==', 'accepted')
    );

    unsub = onSnapshot(
      qAccepted,
      (snapshot) => {
        const friendMap = new Map<string, RealFriend>();

        for (const d of snapshot.docs) {
          const data = d.data();
          const iAmSender = data.senderUid === user.uid;
          const friendUid = iAmSender ? data.receiverUid : data.senderUid;
          if (!friendUid || friendUid === user.uid) continue;

          const fStudentId = ((iAmSender ? data.receiverId : data.senderId) || '')
            .toUpperCase()
            .trim();
          const fUsername = (iAmSender ? data.receiverUsername : data.senderUsername) || '';
          const fName = (iAmSender ? data.receiverName : data.senderName) || 'طالب';
          const fStream = (iAmSender ? data.receiverStream : data.senderStream) || 'scientific';

          friendMap.set(friendUid, {
            id: fStudentId || friendUid,
            uid: friendUid,
            studentId: fStudentId,
            username: fUsername,
            name: fName,
            stream: fStream,
            wilaya: '',
            addedAt: data.date || 'الآن',
          });
        }

        callback(Array.from(friendMap.values()));
      },
      (err) =>
        reportFirestoreIssue(
          err,
          OperationType.LIST,
          'friendRequests',
          'Accepted friends listener error:'
        )
    );
  });

  return () => {
    disposed = true;
    if (unsub) unsub();
  };
}

/**
 * 8. Realtime Study Groups Listener scoped by memberUids, hydrating messages from subcollection.
 */
export function subscribeToStudyGroups(
  _studentId: string,
  callback: (groups: RealStudyGroup[]) => void
): () => void {
  let disposed = false;
  let unsubGroups: (() => void) | null = null;
  const msgUnsubs = new Map<string, () => void>();
  const messagesByGroup = new Map<string, RealStudyGroup['messages']>();
  let latestGroups: RealStudyGroup[] = [];

  const emitCombined = () => {
    if (disposed) return;
    callback(
      latestGroups.map((g) => ({
        ...g,
        messages: messagesByGroup.get(g.id) || g.messages || [],
      }))
    );
  };

  ensureAuth().then((user) => {
    if (disposed) return;
    if (!user) {
      callback([]);
      return;
    }

    const qGroups = query(
      collection(db, 'studyGroups'),
      where('memberUids', 'array-contains', user.uid)
    );

    unsubGroups = onSnapshot(
      qGroups,
      (snapshot) => {
        const activeIds = new Set<string>();
        latestGroups = snapshot.docs.map((d) => {
          activeIds.add(d.id);
          const data = d.data() as Omit<RealStudyGroup, 'id'>;
          return {
            id: d.id,
            ...data,
            messages: messagesByGroup.get(d.id) || [],
          };
        });

        // Clean up message listeners for removed groups
        for (const [gId, unsubMsg] of msgUnsubs.entries()) {
          if (!activeIds.has(gId)) {
            unsubMsg();
            msgUnsubs.delete(gId);
            messagesByGroup.delete(gId);
          }
        }

        // Attach message listeners for new groups
        for (const gId of activeIds) {
          if (!msgUnsubs.has(gId)) {
            const qMsgs = query(
              collection(db, 'studyGroups', gId, 'messages'),
              orderBy('createdAt', 'asc')
            );
            const unsubMsg = onSnapshot(
              qMsgs,
              (msgSnap) => {
                const msgs: RealStudyGroup['messages'] = msgSnap.docs.map((mDoc) => {
                  const m = mDoc.data();
                  return {
                    id: mDoc.id,
                    senderUid: m.senderUid,
                    senderStudentId: m.senderStudentId,
                    senderUsername: m.senderUsername || '',
                    senderName: m.senderName || 'طالب',
                    text: m.text || '',
                    timestamp: m.timestamp || '',
                    createdAt: m.createdAt,
                    audioUrl: m.audioUrl,
                    audioDuration: m.audioDuration,
                    imageUrl: m.imageUrl,
                    links: Array.isArray(m.links) ? m.links : undefined,
                    isEdited: Boolean(m.isEdited),
                  };
                });
                messagesByGroup.set(gId, msgs);
                emitCombined();
              },
              (err) =>
                reportFirestoreIssue(
                  err,
                  OperationType.LIST,
                  `studyGroups/${gId}/messages`,
                  'Study group messages listener error:'
                )
            );
            msgUnsubs.set(gId, unsubMsg);
          }
        }

        emitCombined();
      },
      (err) =>
        reportFirestoreIssue(err, OperationType.LIST, 'studyGroups', 'Study groups listener error:')
    );
  });

  return () => {
    disposed = true;
    if (unsubGroups) unsubGroups();
    for (const unsubMsg of msgUnsubs.values()) {
      unsubMsg();
    }
    msgUnsubs.clear();
    messagesByGroup.clear();
  };
}

/**
 * 9. Create Study Group in Firestore (messages stored in subcollection).
 */
export async function createStudyGroupInDb(group: RealStudyGroup): Promise<void> {
  const user = await ensureAuth();
  if (!user) return;

  try {
    const requestedOtherUids = Array.from(
      new Set([
        ...(group.memberUids || []),
        ...group.members.map((m) => m.uid).filter((u): u is string => Boolean(u)),
      ])
    )
      .filter((u) => u !== user.uid)
      .slice(0, 49);

    // Enforce in code that any member added to the group is an accepted friend
    const acceptedFriendUids = new Set<string>();
    for (const candidateUid of requestedOtherUids) {
      const pairId = getPairDocId(user.uid, candidateUid);
      const frSnap = await getDoc(doc(db, 'friendRequests', pairId));
      if (
        frSnap.exists() &&
        frSnap.data()?.status === 'accepted' &&
        Array.isArray(frSnap.data()?.participantUids) &&
        frSnap.data()!.participantUids.includes(user.uid) &&
        frSnap.data()!.participantUids.includes(candidateUid)
      ) {
        acceptedFriendUids.add(candidateUid);
      }
    }

    if (requestedOtherUids.some((u) => !acceptedFriendUids.has(u))) {
      throw new Error('يمكن فقط إضافة الأصدقاء المقبولين إلى الفوج الدراسي.');
    }

    const memberUids = [user.uid, ...Array.from(acceptedFriendUids)].slice(0, 50);

    const normalizedMembers = group.members
      .slice(0, 50)
      .map((m) =>
        m.role === 'creator'
          ? { ...m, uid: m.uid || user.uid }
          : m
      )
      .filter(
        (m) =>
          m.uid === user.uid ||
          (Boolean(m.uid) && acceptedFriendUids.has(m.uid!))
      );

    const groupRef = doc(db, 'studyGroups', group.id);
    await setDoc(groupRef, {
      id: group.id,
      creatorUid: user.uid,
      memberUids,
      name: group.name.trim().slice(0, 120) || 'فوج دراسي',
      emoji: (group.emoji || '📚').slice(0, 16) || '📚',
      subject: group.subject.trim().slice(0, 100) || 'مراجعة شاملة',
      goal: group.goal.trim().slice(0, 300) || 'المراجعة المشتركة',
      stream: (group.stream || 'scientific').trim().slice(0, 40) || 'scientific',
      createdAt: (group.createdAt || new Date().toLocaleDateString('ar-DZ')).slice(0, 40),
      progressPercent: Number(group.progressPercent || 0),
      members: normalizedMembers,
      updatedAt: serverTimestamp(),
    });

    for (const msg of group.messages || []) {
      const msgRef = doc(db, 'studyGroups', group.id, 'messages', msg.id);
      const msgPayload: Record<string, any> = {
        id: msg.id,
        senderUid: user.uid,
        senderUsername: normalizeUsername(msg.senderUsername).slice(0, 60),
        senderName: (msg.senderName || 'طالب').trim().slice(0, 100) || 'طالب',
        text: (msg.text || '').slice(0, 5000),
        timestamp: (msg.timestamp || 'الآن').slice(0, 40),
        createdAt: serverTimestamp(),
      };
      if (msg.senderStudentId) {
        msgPayload.senderStudentId = msg.senderStudentId.slice(0, 64);
      }
      await setDoc(msgRef, msgPayload);
    }
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.CREATE,
      `studyGroups/${group.id}`,
      'Error creating study group in Firestore:'
    );
    throw error;
  }
}

/**
 * 10. Send Message to Study Group subcollection `studyGroups/{groupId}/messages/{msgId}`.
 */
export async function sendStudyGroupMessageInDb(
  groupId: string,
  message: {
    id: string;
    senderStudentId?: string;
    senderUsername: string;
    senderName: string;
    text: string;
    timestamp: string;
    audioUrl?: string;
    audioDuration?: number;
    imageUrl?: string;
    links?: string[];
  }
): Promise<void> {
  const user = await ensureAuth();
  if (!user || !groupId) return;

  try {
    const msgRef = doc(db, 'studyGroups', groupId, 'messages', message.id);
    const msgPayload: Record<string, any> = {
      id: message.id,
      senderUid: user.uid,
      senderUsername: normalizeUsername(message.senderUsername).slice(0, 60),
      senderName: (message.senderName || 'طالب').trim().slice(0, 100) || 'طالب',
      text: (message.text || '').slice(0, 5000),
      timestamp: (message.timestamp || 'الآن').slice(0, 40),
      createdAt: serverTimestamp(),
    };
    if (message.senderStudentId) msgPayload.senderStudentId = message.senderStudentId.slice(0, 64);
    if (message.audioUrl) {
      msgPayload.audioUrl = message.audioUrl;
      msgPayload.audioDuration = Number(message.audioDuration || 0);
    }
    if (message.imageUrl) {
      msgPayload.imageUrl = message.imageUrl;
    }
    if (Array.isArray(message.links) && message.links.length > 0) {
      msgPayload.links = message.links.slice(0, 20);
    }

    await setDoc(msgRef, msgPayload);

    const summaryText = message.text
      ? message.text
      : message.audioUrl
      ? '🎤 رسالة صوتية'
      : message.imageUrl
      ? '📷 صورة'
      : 'ملف أو رابط';

    await updateDoc(doc(db, 'studyGroups', groupId), {
      lastMessage: {
        id: message.id,
        senderUid: user.uid,
        senderUsername: normalizeUsername(message.senderUsername).slice(0, 60),
        senderName: (message.senderName || 'طالب').trim().slice(0, 100) || 'طالب',
        text: summaryText.slice(0, 500),
        timestamp: (message.timestamp || 'الآن').slice(0, 40),
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.WRITE,
      `studyGroups/${groupId}/messages/${message.id}`,
      'Error sending message to study group:'
    );
  }
}

/**
 * 11. Delete Study Group from Firestore (creator only).
 */
export async function deleteStudyGroupInDb(groupId: string): Promise<void> {
  const user = await ensureAuth();
  if (!user || !groupId) return;

  try {
    await deleteDoc(doc(db, 'studyGroups', groupId));
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.DELETE,
      `studyGroups/${groupId}`,
      'Error deleting study group:'
    );
  }
}

/**
 * 11-b. Self-Leave Study Group (non-creator member removes only their own UID & member entry).
 */
export async function leaveStudyGroupInDb(groupId: string): Promise<void> {
  const user = await ensureAuth();
  if (!user || !groupId) return;

  const groupRef = doc(db, 'studyGroups', groupId);
  try {
    const snap = await getDoc(groupRef);
    if (!snap.exists()) return;
    const data = snap.data();
    if (data.creatorUid === user.uid) {
      throw new Error('لا يمكن لمنشئ الفوج مغادرته، يمكنك حذف الفوج بدلاً من ذلك.');
    }
    const existingUids: string[] = Array.isArray(data.memberUids) ? data.memberUids : [];
    if (!existingUids.includes(user.uid)) return;

    const nextMemberUids = existingUids.filter((u) => u !== user.uid);
    const existingMembers: any[] = Array.isArray(data.members) ? data.members : [];
    const nextMembers = existingMembers.filter((m) => m?.uid !== user.uid);
    if (nextMembers.length !== existingMembers.length - 1) {
      throw new Error('تعذر مطابقة سجل العضوية لمغادرة الفوج.');
    }

    await updateDoc(groupRef, {
      memberUids: nextMemberUids,
      members: nextMembers,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.UPDATE,
      `studyGroups/${groupId}`,
      'Error leaving study group:'
    );
    throw error;
  }
}

/**
 * 12. Permanent Private AI Chat History in Firestore (`users/{uid}/aiChat/...`).
 */
export async function loadAIChatHistoryFromDb(): Promise<
  Array<{ sender: 'user' | 'ai'; text: string; timestamp?: string }> | null
> {
  const user = await ensureAuth();
  if (!user) return null;

  try {
    const chatDocRef = doc(db, 'users', user.uid, 'aiChat', 'history');
    const docSnap = await getDoc(chatDocRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      if (Array.isArray(data.messages) && data.messages.length > 0) {
        return data.messages;
      }
    }
    return null;
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.GET,
      `users/${user.uid}/aiChat/history`,
      'Error loading AI chat history from Firestore:'
    );
    return null;
  }
}

export async function saveAIChatHistoryToDb(
  messages: Array<{
    sender: 'user' | 'ai';
    text: string;
    timestamp?: string;
    sources?: Array<{ title: string; url: string }>;
    lessonLinks?: Array<{ title: string; url: string }>;
    isError?: boolean;
  }>
): Promise<void> {
  if (!Array.isArray(messages) || messages.length === 0) return;

  const user = await ensureAuth();
  if (!user) return;

  try {
    const chatDocRef = doc(db, 'users', user.uid, 'aiChat', 'history');
    const sanitizedMessages = messages
      .filter((m) => m && !m.isError)
      .map((m) => {
        const cleanMsg: Record<string, any> = {
          sender: m.sender,
          text: m.text,
        };
        if (m.timestamp) cleanMsg.timestamp = m.timestamp;
        if (Array.isArray(m.sources) && m.sources.length > 0) cleanMsg.sources = m.sources;
        if (Array.isArray(m.lessonLinks) && m.lessonLinks.length > 0)
          cleanMsg.lessonLinks = m.lessonLinks;
        return cleanMsg;
      });
    if (sanitizedMessages.length === 0) return;
    await setDoc(
      chatDocRef,
      {
        messages: sanitizedMessages,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.WRITE,
      `users/${user.uid}/aiChat/history`,
      'Error saving AI chat history to Firestore:'
    );
  }
}

export async function clearAIChatHistoryInDb(): Promise<void> {
  const user = await ensureAuth();
  if (!user) return;

  try {
    const chatDocRef = doc(db, 'users', user.uid, 'aiChat', 'history');
    await deleteDoc(chatDocRef);
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.DELETE,
      `users/${user.uid}/aiChat/history`,
      'Error clearing AI chat history:'
    );
  }
}

export interface StoredChatSession {
  id: string;
  title: string;
  date: string;
  timestamp: number;
  messagesCount: number;
  messages: Array<{
    sender: 'user' | 'ai';
    text: string;
    sources?: Array<{ title: string; url: string }>;
    lessonLinks?: Array<{ title: string; url: string }>;
  }>;
  streamName?: string;
  academicYear?: string;
}

export async function loadSavedChatSessionsFromDb(): Promise<StoredChatSession[] | null> {
  const user = await ensureAuth();
  if (!user) return null;

  try {
    const sessionsDocRef = doc(db, 'users', user.uid, 'aiChat', 'sessions');
    const docSnap = await getDoc(sessionsDocRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      if (Array.isArray(data.sessions)) {
        return data.sessions as StoredChatSession[];
      }
    }
    return null;
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.GET,
      `users/${user.uid}/aiChat/sessions`,
      'Error loading saved chat sessions from Firestore:'
    );
    return null;
  }
}

export async function saveSavedChatSessionsToDb(sessions: StoredChatSession[]): Promise<void> {
  if (!Array.isArray(sessions)) return;

  const user = await ensureAuth();
  if (!user) return;

  try {
    const sessionsDocRef = doc(db, 'users', user.uid, 'aiChat', 'sessions');
    const sanitizedSessions = sessions.slice(0, 25).map((s) => ({
      id: String(s.id || `session_${Date.now()}`),
      title: String(s.title || 'محادثة دراسية'),
      date: String(s.date || ''),
      timestamp: Number(s.timestamp || Date.now()),
      messagesCount: Number(s.messagesCount || (s.messages ? s.messages.length : 0)),
      streamName: s.streamName ? String(s.streamName) : '',
      academicYear: s.academicYear ? String(s.academicYear) : '',
      messages: (Array.isArray(s.messages) ? s.messages : [])
        .filter((m: any) => m && !m.isError && typeof m.text === 'string' && m.text.trim())
        .map((m: any) => {
          const cleanMsg: Record<string, any> = {
            sender: m.sender === 'user' ? 'user' : 'ai',
            text: m.text,
          };
          if (Array.isArray(m.sources) && m.sources.length > 0) cleanMsg.sources = m.sources;
          if (Array.isArray(m.lessonLinks) && m.lessonLinks.length > 0)
            cleanMsg.lessonLinks = m.lessonLinks;
          return cleanMsg;
        }),
    }));

    await setDoc(
      sessionsDocRef,
      {
        sessions: sanitizedSessions,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.WRITE,
      `users/${user.uid}/aiChat/sessions`,
      'Error saving saved chat sessions to Firestore:'
    );
  }
}

/**
 * 13. Real-time 1-on-1 Direct Chat between Accepted Friends.
 * Uses the exact same deterministic pairId (`uid1_uid2` sorted) as friendRequests.
 */
export interface DirectChatMessage {
  id: string;
  senderUid?: string;
  senderId: string;
  senderName: string;
  senderUsername: string;
  text: string;
  timestamp: string;
  createdAt?: any;
  audioUrl?: string;
  audioDuration?: number;
  imageUrl?: string;
  links?: string[];
  isEdited?: boolean;
}

export function getDirectChatId(uid1: string, uid2: string): string {
  return getPairDocId(uid1, uid2);
}

export async function sendDirectMessage(
  senderAccount: UserAccount,
  receiverUid: string,
  text: string,
  extra?: {
    audioUrl?: string;
    audioDuration?: number;
    imageUrl?: string;
    links?: string[];
    receiverStudentId?: string;
  }
): Promise<void> {
  if ((!text.trim() && !extra?.audioUrl && !extra?.imageUrl) || !receiverUid) return;

  const user = await ensureAuth();
  if (!user) return;

  const myStudentId = ((senderAccount.studentId || 'STUDENT').toUpperCase().trim().slice(0, 64)) || 'STUDENT';
  const safeSenderName = (senderAccount.name || 'طالب').trim().slice(0, 100) || 'طالب';
  const safeSenderUsername = normalizeUsername(senderAccount.username).slice(0, 60);
  const chatId = getDirectChatId(user.uid, receiverUid);
  const participantUids = [user.uid, receiverUid.trim()].sort();
  const msgDocRef = doc(collection(db, 'directChats', chatId, 'messages'));
  const msgTimestamp = new Date()
    .toLocaleTimeString('ar-DZ', {
      hour: '2-digit',
      minute: '2-digit',
    })
    .slice(0, 40);

  const summaryText = text.trim()
    ? text.trim()
    : extra?.audioUrl
    ? '🎤 رسالة صوتية'
    : extra?.imageUrl
    ? '📷 صورة'
    : 'ملف';

  const participantsDisplay = [myStudentId, (extra?.receiverStudentId || '').toUpperCase().trim().slice(0, 64)].filter(
    Boolean
  );

  try {
    // IMPORTANT: Ensure parent directChats/{chatId} exists BEFORE creating the first message
    // so Firestore rules checking isDirectChatParticipant(chatId) succeed.
    await setDoc(
      doc(db, 'directChats', chatId),
      {
        id: chatId,
        participantUids,
        participants: participantsDisplay,
        lastMessage: {
          id: msgDocRef.id,
          senderUid: user.uid,
          senderId: myStudentId,
          senderName: safeSenderName,
          senderUsername: safeSenderUsername,
          text: summaryText.slice(0, 500),
          timestamp: msgTimestamp,
        },
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    const payload: Record<string, any> = {
      id: msgDocRef.id,
      senderUid: user.uid,
      senderId: myStudentId,
      senderName: safeSenderName,
      senderUsername: safeSenderUsername,
      text: text.trim().slice(0, 5000),
      timestamp: msgTimestamp,
      createdAt: serverTimestamp(),
    };

    if (extra?.audioUrl) {
      payload.audioUrl = extra.audioUrl;
      payload.audioDuration = Number(extra.audioDuration || 0);
    }
    if (extra?.imageUrl) {
      payload.imageUrl = extra.imageUrl;
    }
    if (extra?.links && extra.links.length > 0) {
      payload.links = extra.links.slice(0, 20);
    }

    await setDoc(msgDocRef, payload);
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.WRITE,
      `directChats/${chatId}/messages`,
      'Error sending direct message:'
    );
    throw error;
  }
}

/**
 * 14. Real-time Incoming Direct Messages Listener scoped by participantUids.
 * Tracks seen message IDs in localStorage so friend replies that arrived while
 * the app was closed still surface as real unread notifications on next open,
 * without ever re-alerting old already-seen messages.
 */
const SEEN_DIRECT_MSG_KEY = 'taleb_seen_direct_msg_ids';
const SEEN_GROUP_MSG_KEY = 'taleb_seen_group_msg_ids';

function readSeenIdSet(storageKey: string): { exists: boolean; set: Set<string> } {
  if (typeof localStorage === 'undefined') return { exists: false, set: new Set() };
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === null) return { exists: false, set: new Set() };
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { exists: true, set: new Set(parsed.filter((v): v is string => typeof v === 'string')) };
    }
  } catch {}
  return { exists: false, set: new Set() };
}

function writeSeenIdSet(storageKey: string, set: Set<string>) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(Array.from(set).slice(-300)));
  } catch {}
}

export function subscribeToIncomingDirectMessages(
  _myStudentId: string,
  onMessage: (msg: {
    chatId: string;
    messageId: string;
    senderUid: string;
    senderId: string;
    senderName: string;
    text: string;
    timestamp: string;
    isOfflineCatchup?: boolean;
  }) => void
): () => void {
  let disposed = false;
  let unsub: (() => void) | null = null;
  const stored = readSeenIdSet(SEEN_DIRECT_MSG_KEY);
  const hasBaseline = stored.exists;
  let seededInitialBaseline = hasBaseline;
  const processedMsgIds = stored.set;

  ensureAuth().then((user) => {
    if (disposed || !user) return;

    const qChats = query(
      collection(db, 'directChats'),
      where('participantUids', 'array-contains', user.uid),
      limit(50)
    );

    unsub = onSnapshot(
      qChats,
      (snapshot) => {
        // First time on this device: record current lastMessage IDs as baseline so we don't spam old history
        if (!seededInitialBaseline) {
          snapshot.docs.forEach((d) => {
            const lastMsg = d.data().lastMessage;
            if (lastMsg?.id) {
              processedMsgIds.add(lastMsg.id);
            }
          });
          writeSeenIdSet(SEEN_DIRECT_MSG_KEY, processedMsgIds);
          seededInitialBaseline = true;
          return;
        }

        let dirty = false;
        const isFirstSnapshot = snapshot.docChanges().length === snapshot.docs.length && snapshot.docs.length > 0;

        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added' || change.type === 'modified') {
            const data = change.doc.data();
            const lastMsg = data.lastMessage;
            if (
              lastMsg &&
              lastMsg.senderUid !== user.uid &&
              lastMsg.id &&
              !processedMsgIds.has(lastMsg.id)
            ) {
              processedMsgIds.add(lastMsg.id);
              dirty = true;
              onMessage({
                chatId: change.doc.id,
                messageId: String(lastMsg.id),
                senderUid: String(lastMsg.senderUid || ''),
                senderId: String(lastMsg.senderId || lastMsg.senderUid || ''),
                senderName: String(lastMsg.senderName || 'زميل دراسي'),
                text: String(lastMsg.text || 'رسالة جديدة'),
                timestamp: String(lastMsg.timestamp || 'الآن'),
                isOfflineCatchup: isFirstSnapshot && change.type === 'added',
              });
            }
          }
        });

        if (dirty) {
          writeSeenIdSet(SEEN_DIRECT_MSG_KEY, processedMsgIds);
        }
      },
      (err) =>
        reportFirestoreIssue(
          err,
          OperationType.LIST,
          'directChats',
          'Incoming direct messages listener error:'
        )
    );
  });

  return () => {
    disposed = true;
    if (unsub) unsub();
  };
}

/**
 * 14-b. Real-time Incoming Study Group Messages Listener scoped by memberUids.
 * Alerts the student whenever a classmate posts a reply in one of their study groups.
 */
export function subscribeToIncomingStudyGroupMessages(
  onMessage: (msg: {
    groupId: string;
    groupName: string;
    messageId: string;
    senderUid: string;
    senderName: string;
    text: string;
    timestamp: string;
    isOfflineCatchup?: boolean;
  }) => void
): () => void {
  let disposed = false;
  let unsub: (() => void) | null = null;
  const stored = readSeenIdSet(SEEN_GROUP_MSG_KEY);
  let seededInitialBaseline = stored.exists;
  const processedMsgIds = stored.set;

  ensureAuth().then((user) => {
    if (disposed || !user) return;

    const qGroups = query(
      collection(db, 'studyGroups'),
      where('memberUids', 'array-contains', user.uid),
      limit(30)
    );

    unsub = onSnapshot(
      qGroups,
      (snapshot) => {
        if (!seededInitialBaseline) {
          snapshot.docs.forEach((d) => {
            const lastMsg = d.data().lastMessage;
            if (lastMsg?.id) {
              processedMsgIds.add(`${d.id}:${lastMsg.id}`);
            }
          });
          writeSeenIdSet(SEEN_GROUP_MSG_KEY, processedMsgIds);
          seededInitialBaseline = true;
          return;
        }

        let dirty = false;
        const isFirstSnapshot = snapshot.docChanges().length === snapshot.docs.length && snapshot.docs.length > 0;

        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added' || change.type === 'modified') {
            const data = change.doc.data();
            const lastMsg = data.lastMessage;
            if (!lastMsg?.id || lastMsg.senderUid === user.uid) return;
            const seenKey = `${change.doc.id}:${lastMsg.id}`;
            if (processedMsgIds.has(seenKey)) return;

            processedMsgIds.add(seenKey);
            dirty = true;
            onMessage({
              groupId: change.doc.id,
              groupName: String(data.name || 'فوج دراسي'),
              messageId: String(lastMsg.id),
              senderUid: String(lastMsg.senderUid || ''),
              senderName: String(lastMsg.senderName || 'زميل'),
              text: String(lastMsg.text || 'رسالة جديدة في الفوج'),
              timestamp: String(lastMsg.timestamp || 'الآن'),
              isOfflineCatchup: isFirstSnapshot && change.type === 'added',
            });
          }
        });

        if (dirty) {
          writeSeenIdSet(SEEN_GROUP_MSG_KEY, processedMsgIds);
        }
      },
      (err) =>
        reportFirestoreIssue(
          err,
          OperationType.LIST,
          'studyGroups',
          'Incoming study group messages listener error:'
        )
    );
  });

  return () => {
    disposed = true;
    if (unsub) unsub();
  };
}

export function subscribeToDirectChat(
  friendUid: string,
  callback: (messages: DirectChatMessage[]) => void
): () => void {
  if (!friendUid) {
    callback([]);
    return () => {};
  }

  let disposed = false;
  let unsub: (() => void) | null = null;

  ensureAuth().then((user) => {
    if (disposed) return;
    if (!user) {
      callback([]);
      return;
    }

    const chatId = getDirectChatId(user.uid, friendUid);
    const msgsRef = collection(db, 'directChats', chatId, 'messages');
    const qMsgs = query(msgsRef, orderBy('createdAt', 'asc'));

    unsub = onSnapshot(
      qMsgs,
      (snapshot) => {
        const messages: DirectChatMessage[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DirectChatMessage, 'id'>),
        }));
        callback(messages);
      },
      (err) =>
        reportFirestoreIssue(
          err,
          OperationType.LIST,
          `directChats/${chatId}/messages`,
          'Direct chat listener error:'
        )
    );
  });

  return () => {
    disposed = true;
    if (unsub) unsub();
  };
}

export async function deleteDirectChatMessage(chatId: string, messageId: string): Promise<void> {
  const user = await ensureAuth();
  if (!user || !chatId || !messageId) return;

  try {
    await deleteDoc(doc(db, 'directChats', chatId, 'messages', messageId));
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.DELETE,
      `directChats/${chatId}/messages/${messageId}`,
      'Error deleting direct message:'
    );
  }
}

export async function updateDirectChatMessage(
  chatId: string,
  messageId: string,
  newText: string
): Promise<void> {
  const user = await ensureAuth();
  if (!user || !chatId || !messageId || !newText.trim()) return;

  try {
    await updateDoc(doc(db, 'directChats', chatId, 'messages', messageId), {
      text: newText.trim().slice(0, 5000),
      isEdited: true,
      editedAt: serverTimestamp(),
    });
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.UPDATE,
      `directChats/${chatId}/messages/${messageId}`,
      'Error updating direct message:'
    );
  }
}

export async function deleteStudyGroupMessageInDb(
  groupId: string,
  messageId: string
): Promise<void> {
  const user = await ensureAuth();
  if (!user || !groupId || !messageId) return;

  try {
    await deleteDoc(doc(db, 'studyGroups', groupId, 'messages', messageId));
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.DELETE,
      `studyGroups/${groupId}/messages/${messageId}`,
      'Error deleting study group message:'
    );
  }
}

export async function updateStudyGroupMessageInDb(
  groupId: string,
  messageId: string,
  newText: string
): Promise<void> {
  const user = await ensureAuth();
  if (!user || !groupId || !messageId || !newText.trim()) return;

  try {
    await updateDoc(doc(db, 'studyGroups', groupId, 'messages', messageId), {
      text: newText.trim().slice(0, 5000),
      isEdited: true,
      editedAt: serverTimestamp(),
    });
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.UPDATE,
      `studyGroups/${groupId}/messages/${messageId}`,
      'Error updating study group message:'
    );
  }
}

// ==========================================
// 15. APP REVIEWS, RATINGS, VOTES SUBCOLLECTION & REPLIES SUBCOLLECTION
// ==========================================

export interface AppReviewReply {
  id: string;
  ownerUid?: string;
  studentId: string;
  authorName: string;
  stream?: string;
  content: string;
  createdAt: number;
}

export interface AppReview {
  id: string;
  ownerUid?: string;
  studentId: string;
  authorName: string;
  academicYear?: string;
  stream: string;
  targetGrade?: string;
  studentNote?: string;
  rating: number; // 1 to 5
  tag: string;
  content: string;
  likes: string[]; // array of voterUid
  dislikes: string[]; // array of voterUid
  replies: AppReviewReply[];
  createdAt: any;
}

/**
 * Submit a new student review to Firestore (excludes wilaya PII).
 */
export async function submitAppReview(review: {
  studentId: string;
  authorName: string;
  academicYear?: string;
  stream: string;
  targetGrade?: string;
  studentNote?: string;
  rating: number;
  tag: string;
  content: string;
}): Promise<string> {
  const user = await ensureAuth();
  if (!user) {
    throw new Error('تعذّر التحقق من هويتك، أعد تحميل الصفحة.');
  }

  const reviewsRef = collection(db, 'app_reviews');
  const reviewDoc = doc(reviewsRef);
  const newReviewPayload: Record<string, any> = {
    id: reviewDoc.id,
    ownerUid: user.uid,
    studentId: (review.studentId || 'STUDENT').trim().slice(0, 64) || 'STUDENT',
    authorName: (review.authorName || 'طالب').trim().slice(0, 100) || 'طالب',
    stream: (review.stream || 'scientific').trim().slice(0, 60) || 'scientific',
    rating: Math.max(1, Math.min(5, Number(review.rating) || 5)),
    tag: (review.tag || 'تجربة البكالوريا 🎓').trim().slice(0, 80) || 'تجربة البكالوريا 🎓',
    content: review.content.trim().slice(0, 2000),
    createdAt: serverTimestamp(),
  };

  if (review.academicYear && review.academicYear.trim()) {
    newReviewPayload.academicYear = review.academicYear.trim().slice(0, 60);
  }
  if (review.targetGrade && review.targetGrade.trim()) {
    newReviewPayload.targetGrade = review.targetGrade.trim().slice(0, 20);
  }
  if (review.studentNote && review.studentNote.trim()) {
    newReviewPayload.studentNote = review.studentNote.trim().slice(0, 300);
  }

  try {
    await setDoc(reviewDoc, newReviewPayload);
    return reviewDoc.id;
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.CREATE,
      `app_reviews/${reviewDoc.id}`,
      'Error submitting app review:'
    );
    throw error;
  }
}

/**
 * Real-time listener for app reviews (limit 50) + votes & replies subcollections.
 */
export function subscribeToAppReviews(callback: (reviews: AppReview[]) => void): () => void {
  let disposed = false;
  let unsubReviews: (() => void) | null = null;
  const subUnsubs = new Map<string, () => void>();
  const votesByReview = new Map<string, { likes: string[]; dislikes: string[] }>();
  const repliesByReview = new Map<string, AppReviewReply[]>();
  let baseReviews: Array<Omit<AppReview, 'likes' | 'dislikes' | 'replies'>> = [];

  const emitCombined = () => {
    if (disposed) return;
    callback(
      baseReviews.map((r) => {
        const votes = votesByReview.get(r.id) || { likes: [], dislikes: [] };
        const replies = repliesByReview.get(r.id) || [];
        return {
          ...r,
          likes: votes.likes,
          dislikes: votes.dislikes,
          replies,
        };
      })
    );
  };

  ensureAuth().then((user) => {
    if (disposed) return;
    if (!user) {
      callback([]);
      return;
    }

    const reviewsRef = collection(db, 'app_reviews');
    const qReviews = query(reviewsRef, orderBy('createdAt', 'desc'), limit(50));

    unsubReviews = onSnapshot(
      qReviews,
      (snapshot) => {
        const activeIds = new Set<string>();
        baseReviews = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          activeIds.add(docSnap.id);
          return {
            id: docSnap.id,
            ownerUid: data.ownerUid,
            studentId: data.studentId || '',
            authorName: data.authorName || 'طالب',
            academicYear: data.academicYear,
            stream: data.stream || 'عام',
            targetGrade: data.targetGrade,
            studentNote: data.studentNote,
            rating: data.rating || 5,
            tag: data.tag || 'تجربة البكالوريا 🎓',
            content: data.content || '',
            createdAt: data.createdAt,
          };
        });

        for (const [key, unsub] of subUnsubs.entries()) {
          const rId = key.split(':')[0];
          if (!activeIds.has(rId)) {
            unsub();
            subUnsubs.delete(key);
            votesByReview.delete(rId);
            repliesByReview.delete(rId);
          }
        }

        for (const rId of activeIds) {
          const votesKey = `${rId}:votes`;
          if (!subUnsubs.has(votesKey)) {
            const unsubVotes = onSnapshot(
              collection(db, 'app_reviews', rId, 'votes'),
              (vSnap) => {
                const likes: string[] = [];
                const dislikes: string[] = [];
                vSnap.docs.forEach((vDoc) => {
                  const v = vDoc.data();
                  if (v.vote === 'like') likes.push(vDoc.id);
                  else if (v.vote === 'dislike') dislikes.push(vDoc.id);
                });
                votesByReview.set(rId, { likes, dislikes });
                emitCombined();
              },
              () => {}
            );
            subUnsubs.set(votesKey, unsubVotes);
          }

          const repliesKey = `${rId}:replies`;
          if (!subUnsubs.has(repliesKey)) {
            const qReplies = query(
              collection(db, 'app_reviews', rId, 'replies'),
              orderBy('createdAt', 'asc')
            );
            const unsubReplies = onSnapshot(
              qReplies,
              (repSnap) => {
                const reps: AppReviewReply[] = repSnap.docs.map((repDoc) => {
                  const d = repDoc.data();
                  const createdMs =
                    typeof d.createdAt?.toMillis === 'function'
                      ? d.createdAt.toMillis()
                      : Number(d.createdAt || Date.now());
                  return {
                    id: repDoc.id,
                    ownerUid: d.ownerUid,
                    studentId: d.studentId || '',
                    authorName: d.authorName || 'طالب',
                    stream: d.stream,
                    content: d.content || '',
                    createdAt: createdMs,
                  };
                });
                repliesByReview.set(rId, reps);
                emitCombined();
              },
              () => {}
            );
            subUnsubs.set(repliesKey, unsubReplies);
          }
        }

        emitCombined();
      },
      (error) => {
        reportFirestoreIssue(error, OperationType.LIST, 'app_reviews', 'App reviews listener error:');
        callback([]);
      }
    );
  });

  return () => {
    disposed = true;
    if (unsubReviews) unsubReviews();
    for (const unsub of subUnsubs.values()) {
      unsub();
    }
    subUnsubs.clear();
    votesByReview.clear();
    repliesByReview.clear();
  };
}

/**
 * Toggle Like on an app review via `app_reviews/{reviewId}/votes/{voterUid}`
 */
export async function toggleReviewLike(reviewId: string, _studentId?: string): Promise<void> {
  if (!reviewId) return;
  const user = await ensureAuth();
  if (!user) return;

  try {
    const voteRef = doc(db, 'app_reviews', reviewId, 'votes', user.uid);
    const snap = await getDoc(voteRef);
    if (snap.exists() && snap.data()?.vote === 'like') {
      await deleteDoc(voteRef);
    } else {
      await setDoc(voteRef, {
        ownerUid: user.uid,
        voterUid: user.uid,
        vote: 'like',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    reportFirestoreIssue(
      err,
      OperationType.WRITE,
      `app_reviews/${reviewId}/votes/${user.uid}`,
      'Error toggling review like:'
    );
  }
}

/**
 * Toggle Dislike on an app review via `app_reviews/{reviewId}/votes/{voterUid}`
 */
export async function toggleReviewDislike(reviewId: string, _studentId?: string): Promise<void> {
  if (!reviewId) return;
  const user = await ensureAuth();
  if (!user) return;

  try {
    const voteRef = doc(db, 'app_reviews', reviewId, 'votes', user.uid);
    const snap = await getDoc(voteRef);
    if (snap.exists() && snap.data()?.vote === 'dislike') {
      await deleteDoc(voteRef);
    } else {
      await setDoc(voteRef, {
        ownerUid: user.uid,
        voterUid: user.uid,
        vote: 'dislike',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    reportFirestoreIssue(
      err,
      OperationType.WRITE,
      `app_reviews/${reviewId}/votes/${user.uid}`,
      'Error toggling review dislike:'
    );
  }
}

/**
 * Add a reply to a review via `app_reviews/{reviewId}/replies/{replyId}`
 */
export async function addReviewReply(
  reviewId: string,
  reply: {
    studentId: string;
    authorName: string;
    stream?: string;
    content: string;
  }
): Promise<void> {
  if (!reviewId || !reply.content.trim()) return;
  const user = await ensureAuth();
  if (!user) return;

  try {
    const replyRef = doc(collection(db, 'app_reviews', reviewId, 'replies'));
    const payload: Record<string, any> = {
      id: replyRef.id,
      ownerUid: user.uid,
      studentId: (reply.studentId || 'STUDENT').trim().slice(0, 64) || 'STUDENT',
      authorName: (reply.authorName || 'طالب').trim().slice(0, 100) || 'طالب',
      content: reply.content.trim().slice(0, 1000),
      createdAt: serverTimestamp(),
    };
    if (reply.stream && reply.stream.trim()) {
      payload.stream = reply.stream.trim().slice(0, 60);
    }
    await setDoc(replyRef, payload);
  } catch (err) {
    reportFirestoreIssue(
      err,
      OperationType.CREATE,
      `app_reviews/${reviewId}/replies`,
      'Error adding review reply:'
    );
  }
}

/**
 * Update an existing app review owned by the current user (`ownerUid == auth.currentUser.uid`).
 * Strictly touches only fields permitted by firestore.rules (`authorName`, `rating`, `tag`, `content`, `targetGrade`, `studentNote`).
 */
export async function updateAppReview(
  reviewId: string,
  updates: {
    authorName: string;
    rating: number;
    tag: string;
    content: string;
    targetGrade?: string | null;
    studentNote?: string | null;
  }
): Promise<void> {
  if (!reviewId || !updates.content.trim()) return;
  const user = await ensureAuth();
  if (!user) {
    throw new Error('تعذّر التحقق من هويتك، أعد تحميل الصفحة.');
  }

  const updatePayload: Record<string, any> = {
    authorName: (updates.authorName || 'طالب').trim().slice(0, 100) || 'طالب',
    rating: Math.max(1, Math.min(5, Number(updates.rating) || 5)),
    tag: (updates.tag || 'تجربة البكالوريا 🎓').trim().slice(0, 80) || 'تجربة البكالوريا 🎓',
    content: updates.content.trim().slice(0, 2000),
  };

  if (updates.targetGrade !== undefined) {
    const trimmedGrade = (updates.targetGrade || '').trim();
    updatePayload.targetGrade = trimmedGrade ? trimmedGrade.slice(0, 20) : deleteField();
  }
  if (updates.studentNote !== undefined) {
    const trimmedNote = (updates.studentNote || '').trim();
    updatePayload.studentNote = trimmedNote ? trimmedNote.slice(0, 300) : deleteField();
  }

  try {
    await updateDoc(doc(db, 'app_reviews', reviewId), updatePayload);
  } catch (err) {
    reportFirestoreIssue(
      err,
      OperationType.UPDATE,
      `app_reviews/${reviewId}`,
      'Error updating app review:'
    );
    throw err;
  }
}

/**
 * Delete an app review owned by the current user (`ownerUid == auth.currentUser.uid`).
 */
export async function deleteAppReview(reviewId: string): Promise<void> {
  if (!reviewId) return;
  const user = await ensureAuth();
  if (!user) {
    throw new Error('تعذّر التحقق من هويتك، أعد تحميل الصفحة.');
  }

  try {
    await deleteDoc(doc(db, 'app_reviews', reviewId));
  } catch (err) {
    reportFirestoreIssue(
      err,
      OperationType.DELETE,
      `app_reviews/${reviewId}`,
      'Error deleting app review:'
    );
    throw err;
  }
}

/**
 * Delete a reply owned by the current user (`ownerUid == auth.currentUser.uid`).
 */
export async function deleteReviewReply(reviewId: string, replyId: string): Promise<void> {
  if (!reviewId || !replyId) return;
  const user = await ensureAuth();
  if (!user) {
    throw new Error('تعذّر التحقق من هويتك، أعد تحميل الصفحة.');
  }

  try {
    await deleteDoc(doc(db, 'app_reviews', reviewId, 'replies', replyId));
  } catch (err) {
    reportFirestoreIssue(
      err,
      OperationType.DELETE,
      `app_reviews/${reviewId}/replies/${replyId}`,
      'Error deleting review reply:'
    );
    throw err;
  }
}

// ==========================================
// 16. REAL-TIME SCHEDULE PERSISTENCE & SYNC (`users/{uid}/schedule/main`)
// ==========================================

/**
 * Save schedule slots to Firestore under `users/{uid}/schedule/main`.
 */
export async function saveScheduleSlotsToDb(slots: ScheduleSlot[]): Promise<void> {
  if (!Array.isArray(slots)) return;
  const user = await ensureAuth();
  if (!user) return;

  try {
    const scheduleDocRef = doc(db, 'users', user.uid, 'schedule', 'main');

    const sanitizedSlots = slots.map((s) => ({
      id: s.id || `slot-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      day: s.day,
      time: s.time || '',
      subject: s.subject || '',
      topic: s.topic || '',
      color: s.color || 'bg-teal-500',
      isCompleted: Boolean(s.isCompleted),
      alarmEnabled: s.alarmEnabled !== false,
      sessionType: s.sessionType || 'exercise',
      notes: s.notes || '',
    }));

    await setDoc(
      scheduleDocRef,
      {
        slots: sanitizedSlots,
        totalSlots: sanitizedSlots.length,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    reportFirestoreIssue(
      error,
      OperationType.WRITE,
      `users/${user.uid}/schedule/main`,
      'Error saving schedule slots to Firestore:'
    );
  }
}

/**
 * Real-time listener for user schedule slots under `users/{uid}/schedule/main`.
 */
export function subscribeToScheduleSlots(callback: (slots: ScheduleSlot[]) => void): () => void {
  let disposed = false;
  let unsub: (() => void) | null = null;

  ensureAuth().then((user) => {
    if (disposed || !user) return;

    const scheduleDocRef = doc(db, 'users', user.uid, 'schedule', 'main');
    unsub = onSnapshot(
      scheduleDocRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (Array.isArray(data.slots)) {
            callback(data.slots as ScheduleSlot[]);
          }
        }
      },
      (err) => {
        reportFirestoreIssue(
          err,
          OperationType.GET,
          `users/${user.uid}/schedule/main`,
          'Schedule listener error in Firestore:'
        );
      }
    );
  });

  return () => {
    disposed = true;
    if (unsub) unsub();
  };
}

// ==========================================
// 17. PRIVATE USER APPDATA SYNC (`users/{uid}/appData/{docId}`)
// ==========================================

export type UserAppDataDocId =
  | 'notes'
  | 'grades'
  | 'pomodoro'
  | 'progress'
  | 'spacedRepetition'
  | 'achievements'
  | 'activity'
  | 'teachersLibrary';

export async function loadUserAppData<T = any>(docId: UserAppDataDocId): Promise<T | null> {
  const user = await ensureAuth();
  if (!user) return null;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid, 'appData', docId));
    if (snap.exists()) {
      return (snap.data()?.data ?? null) as T | null;
    }
    return null;
  } catch (err) {
    console.warn(`Warning loading appData/${docId}:`, err);
    return null;
  }
}

export async function saveUserAppData(docId: UserAppDataDocId, data: any): Promise<void> {
  const user = await ensureAuth();
  if (!user) return;
  try {
    await setDoc(doc(db, 'users', user.uid, 'appData', docId), {
      data: data ?? null,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn(`Warning saving appData/${docId}:`, err);
  }
}

// ==========================================
// 18. BLOCK / UNBLOCK USERS (`users/{uid}/blockedUsers/{blockedUid}`)
// ==========================================

export interface BlockedUserRecord {
  blockedUid: string;
  blockedStudentId?: string | null;
  blockedName?: string | null;
  reason?: string | null;
  createdAt?: any;
}

export async function blockUser(target: {
  uid: string;
  studentId?: string;
  name?: string;
  reason?: string;
}): Promise<void> {
  const targetUid = target.uid?.trim();
  if (!targetUid) throw new Error('معرّف المستخدم غير متوفر للحظر.');
  const user = await ensureAuth();
  if (!user) throw new Error('تعذّر التحقق من هويتك.');
  if (targetUid === user.uid) throw new Error('لا يمكنك حظر حسابك الشخصي.');

  try {
    await setDoc(doc(db, 'users', user.uid, 'blockedUsers', targetUid), {
      blockedUid: targetUid,
      blockedStudentId: target.studentId ? target.studentId.slice(0, 64) : null,
      blockedName: target.name ? target.name.slice(0, 100) : null,
      reason: target.reason ? target.reason.slice(0, 200) : null,
      createdAt: serverTimestamp(),
    });

    // Remove existing friendship / pending request if one exists
    try {
      const pairId = getPairDocId(user.uid, targetUid);
      const reqRef = doc(db, 'friendRequests', pairId);
      const reqSnap = await getDoc(reqRef);
      if (reqSnap.exists()) {
        await deleteDoc(reqRef);
      }
    } catch {}
  } catch (err) {
    reportFirestoreIssue(
      err,
      OperationType.WRITE,
      `users/${user.uid}/blockedUsers/${targetUid}`,
      'Error blocking user:'
    );
    throw err;
  }
}

export async function unblockUser(targetUid: string): Promise<void> {
  if (!targetUid?.trim()) return;
  const user = await ensureAuth();
  if (!user) return;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'blockedUsers', targetUid.trim()));
  } catch (err) {
    reportFirestoreIssue(
      err,
      OperationType.DELETE,
      `users/${user.uid}/blockedUsers/${targetUid}`,
      'Error unblocking user:'
    );
    throw err;
  }
}

export function subscribeToBlockedUsers(
  callback: (blocked: BlockedUserRecord[]) => void
): () => void {
  let disposed = false;
  let unsub: (() => void) | null = null;

  ensureAuth().then((user) => {
    if (disposed || !user) return;
    const ref = collection(db, 'users', user.uid, 'blockedUsers');
    unsub = onSnapshot(
      ref,
      (snap) => {
        const list: BlockedUserRecord[] = snap.docs.map((d) => ({
          ...(d.data() as BlockedUserRecord),
          blockedUid: d.id,
        }));
        callback(list);
      },
      (err) => {
        console.warn('Blocked users listener warning:', err);
        callback([]);
      }
    );
  });

  return () => {
    disposed = true;
    if (unsub) unsub();
  };
}

// ==========================================
// 19. CLIENT-SIDE ACCOUNT & PERSONAL DATA DELETION
// ==========================================

export async function deleteMyAccountData(studentId?: string): Promise<{
  authDeleted: boolean;
  requiresRecentLogin: boolean;
  deletedSummary: string[];
}> {
  const user = await ensureAuth();
  const deletedSummary: string[] = [];
  let authDeleted = false;
  let requiresRecentLogin = false;

  if (user) {
    const uid = user.uid;

    // 1. Delete student private profile + public card
    if (studentId) {
      const normalized = studentId.trim().toUpperCase();
      if (/^[a-zA-Z0-9_\-]+$/.test(normalized)) {
        try {
          await deleteDoc(doc(db, 'students', normalized, 'private', 'profile'));
          deletedSummary.push('البيانات الخاصة للملف الشخصي');
        } catch {}
        try {
          await deleteDoc(doc(db, 'students', normalized));
          deletedSummary.push('بطاقة الطالب العامة');
        } catch {}
      }
    }

    // 2. Delete user-scoped aiChat, schedule, appData, blockedUsers
    for (const chatDoc of ['history', 'sessions']) {
      try {
        await deleteDoc(doc(db, 'users', uid, 'aiChat', chatDoc));
      } catch {}
    }
    try {
      await deleteDoc(doc(db, 'users', uid, 'schedule', 'main'));
      deletedSummary.push('الجدول الزمني وسجل الرفيق الذكي');
    } catch {}

    const appDataDocs: UserAppDataDocId[] = [
      'notes',
      'grades',
      'pomodoro',
      'progress',
      'spacedRepetition',
      'achievements',
      'activity',
    ];
    for (const docId of appDataDocs) {
      try {
        await deleteDoc(doc(db, 'users', uid, 'appData', docId));
      } catch {}
    }
    deletedSummary.push('الملاحظات والنقاط والإنجازات السحابية');

    try {
      const blockedSnap = await getDocs(collection(db, 'users', uid, 'blockedUsers'));
      for (const b of blockedSnap.docs) {
        await deleteDoc(b.ref);
      }
    } catch {}

    // 3. Delete user's own friendRequests / friendships
    try {
      const reqSnap = await getDocs(
        query(collection(db, 'friendRequests'), where('participantUids', 'array-contains', uid))
      );
      for (const r of reqSnap.docs) {
        await deleteDoc(r.ref);
      }
      if (reqSnap.docs.length > 0) deletedSummary.push('طلبات الصداقة');
    } catch {}

    // 3b. Delete user's own messages in directChats (participant-gated)
    try {
      const chatSnap = await getDocs(
        query(collection(db, 'directChats'), where('participantUids', 'array-contains', uid))
      );
      let deletedDirectMsgs = 0;
      for (const ch of chatSnap.docs) {
        try {
          const ownMsgs = await getDocs(
            query(
              collection(db, 'directChats', ch.id, 'messages'),
              where('senderUid', '==', uid),
              limit(200)
            )
          );
          for (const m of ownMsgs.docs) {
            await deleteDoc(m.ref);
            deletedDirectMsgs++;
          }
        } catch {}
      }
      if (deletedDirectMsgs > 0) deletedSummary.push(`رسائلك في المحادثات الخاصة (${deletedDirectMsgs})`);
    } catch {}

    // 4. Delete user's own messages inside studyGroups, then delete created groups / leave joined groups
    try {
      const grpSnap = await getDocs(
        query(collection(db, 'studyGroups'), where('memberUids', 'array-contains', uid))
      );
      let deletedGroupMsgs = 0;
      for (const g of grpSnap.docs) {
        // Delete own messages BEFORE leaving/deleting the group so isGroupMember passes
        try {
          const ownGMsgs = await getDocs(
            query(
              collection(db, 'studyGroups', g.id, 'messages'),
              where('senderUid', '==', uid),
              limit(200)
            )
          );
          for (const gm of ownGMsgs.docs) {
            await deleteDoc(gm.ref);
            deletedGroupMsgs++;
          }
        } catch {}

        const data = g.data();
        if (data.creatorUid === uid) {
          await deleteDoc(g.ref);
        } else {
          const nextMemberUids = (Array.isArray(data.memberUids) ? data.memberUids : []).filter(
            (m: string) => m !== uid
          );
          const nextMembers = (Array.isArray(data.members) ? data.members : []).filter(
            (m: any) => m?.uid !== uid && m?.studentId !== studentId
          );
          if (nextMemberUids.length >= 1 && nextMembers.length >= 1) {
            await updateDoc(g.ref, {
              memberUids: nextMemberUids,
              members: nextMembers,
              updatedAt: serverTimestamp(),
            });
          }
        }
      }
      if (deletedGroupMsgs > 0) deletedSummary.push(`رسائلك في الأفواج (${deletedGroupMsgs})`);
      if (grpSnap.docs.length > 0) deletedSummary.push('أفواج الدراسة');
    } catch {}

    // 5. Delete user's own app reviews
    try {
      const revSnap = await getDocs(
        query(collection(db, 'app_reviews'), where('ownerUid', '==', uid), limit(50))
      );
      for (const rv of revSnap.docs) {
        await deleteDoc(rv.ref);
      }
      if (revSnap.docs.length > 0) deletedSummary.push('التقييمات المنشورة');
    } catch {}

    // 6. Attempt deleting Firebase Auth user
    try {
      await user.delete();
      authDeleted = true;
      deletedSummary.push('حساب المصادقة');
    } catch (authErr: any) {
      if (authErr?.code === 'auth/requires-recent-login') {
        requiresRecentLogin = true;
      }
      try {
        await auth.signOut();
      } catch {}
    }
  }

  // 7. Reset cached profile fingerprint & clear localStorage
  lastSyncedProfileFingerprint = null;
  lastSyncedStudentId = null;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('taleb_') || k.startsWith('bac_'))) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    deletedSummary.push('البيانات المحفوظة على هذا الجهاز');
  } catch {}

  return {
    authDeleted,
    requiresRecentLogin,
    deletedSummary,
  };
}

// ==========================================
// 21. ADMIN MODERATION (VERIFIED ADMIN ONLY)
// ==========================================

export const ADMIN_EMAIL = '0flimoh0@gmail.com';

export function isCurrentUserAdmin(): boolean {
  const user = auth.currentUser;
  if (!user) return false;
  return user.email === ADMIN_EMAIL && user.emailVerified === true;
}

export async function adminDeleteReview(reviewId: string): Promise<void> {
  if (!isCurrentUserAdmin()) {
    throw new Error('هذا الإجراء متاح لحساب المشرف الموثق فقط.');
  }
  await deleteDoc(doc(db, 'app_reviews', reviewId));
}

export async function adminDeleteReply(reviewId: string, replyId: string): Promise<void> {
  if (!isCurrentUserAdmin()) {
    throw new Error('هذا الإجراء متاح لحساب المشرف الموثق فقط.');
  }
  await deleteDoc(doc(db, 'app_reviews', reviewId, 'replies', replyId));
}
