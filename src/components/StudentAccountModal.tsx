import React, { useState, useEffect } from 'react';
import {
  User,
  UserPlus,
  Copy,
  Check,
  X,
  Share2,
  Clock,
  Sparkles,
  Smartphone,
  Wifi,
  Users,
  Edit3,
  Save,
  Send,
  Trash2,
  FolderPlus,
  MessageSquare,
  Flame,
  Target,
  Plus,
  CheckSquare,
  Square,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  IdCard,
  Search,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  Inbox,
  SendHorizontal,
  Loader2,
  LogOut,
  Ban,
  Flag,
} from 'lucide-react';
import { StreamType, AcademicYearType, UserAccount, RealFriend, RealFriendRequest, RealStudyGroup, TechEngineeringBranch } from '../types';
import { soundEngine } from '../utils/audio';
import { normalizeStudentId, isStudentIdMatchingYear, generateRandomSuffix } from '../utils/studentIdHelper';
import { getStreamInfoForYear, getStreamLabel, ACADEMIC_YEARS_LIST, TECH_MATH_BRANCHES } from '../data/streamsData';
import { formatChatMessageTime } from '../utils/chatTime';
import { auth } from '../firebase';
import {
  syncStudentProfile,
  searchRealStudent,
  sendRealFriendRequest,
  respondToRealFriendRequest,
  removeFriendFromDb,
  subscribeToFriendRequests,
  subscribeToFriendsList,
  subscribeToStudyGroups,
  createStudyGroupInDb,
  sendStudyGroupMessageInDb,
  deleteStudyGroupInDb,
  leaveStudyGroupInDb,
  subscribeToBlockedUsers,
  unblockUser,
  subscribeToMyReports,
  deleteMyAccountData,
  isCurrentUserAdmin,
  BlockedUserRecord,
  SafetyReportRecord,
  FirestoreStudentProfile,
} from '../services/firestoreService';
import { setActivityMetric } from '../utils/activityTracker';
import { AdminModerationPanel } from './AdminModerationPanel';

export type { RealStudyGroup };

interface StudentAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStream: StreamType;
  currentAcademicYear: AcademicYearType;
  techBranch?: TechEngineeringBranch;
  onSelectTechBranch?: (branch: TechEngineeringBranch) => void;
  account?: UserAccount;
  onUpdateAccount?: (updated: UserAccount) => void;
}

type AccountTab = 'profile' | 'friends' | 'groups' | 'privacy' | 'admin';

export const StudentAccountModal: React.FC<StudentAccountModalProps> = ({
  isOpen,
  onClose,
  currentStream,
  currentAcademicYear,
  techBranch = 'methods',
  onSelectTechBranch,
  account: propAccount,
  onUpdateAccount,
}) => {
  const [activeTab, setActiveTab] = useState<AccountTab>('profile');
  const streamInfo = getStreamInfoForYear(currentStream, currentAcademicYear);
  const currentYearInfo = ACADEMIC_YEARS_LIST.find((y) => y.id === currentAcademicYear);

  // 1. User Personal Account State with Official Student ID (Strictly aligned to currentAcademicYear)
  const [account, setAccount] = useState<UserAccount>(() => {
    if (propAccount) {
      return {
        ...propAccount,
        studentId: normalizeStudentId(propAccount.studentId, currentAcademicYear),
        academicYear: currentAcademicYear,
      };
    }
    const saved = localStorage.getItem('taleb_user_account');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.name && parsed.name.includes('2025')) {
          parsed.name = parsed.name.replace('2025', '2027');
        }
        parsed.studentId = normalizeStudentId(parsed.studentId, currentAcademicYear);
        parsed.academicYear = currentAcademicYear;
        return parsed;
      } catch {}
    }
    const randomSuffix = generateRandomSuffix(8);
    const defaultName =
      currentAcademicYear === '1as'
        ? 'طالب الأولى ثانوي (1AS)'
        : currentAcademicYear === '2as'
        ? 'طالب الثانية ثانوي (2AS)'
        : currentAcademicYear === '4am_bem'
        ? 'طالب شهادة BEM'
        : 'طالب بكالوريا 2027';
    return {
      id: `usr-${randomSuffix}`,
      studentId: normalizeStudentId(null, currentAcademicYear),
      name: defaultName,
      username: `@taleb_${randomSuffix.toLowerCase()}`,
      stream: currentStream,
      wilaya: 'الجزائر العاصمة',
      targetGrade: '17.50',
      bio: 'عازم على نيل شهادة البكالوريا بتفوق وامتياز إن شاء الله 🎯',
    };
  });

  // Always keep account state in sync when propAccount or academicYear changes
  useEffect(() => {
    if (propAccount) {
      setAccount({
        ...propAccount,
        studentId: normalizeStudentId(propAccount.studentId, currentAcademicYear),
        academicYear: currentAcademicYear,
      });
    }
  }, [propAccount, currentAcademicYear]);

  const [isEditingAccount, setIsEditingAccount] = useState(false);
  const [editName, setEditName] = useState(account.name);
  const [editUsername, setEditUsername] = useState(account.username);
  const [editWilaya, setEditWilaya] = useState(account.wilaya || 'الجزائر العاصمة');
  const [editTargetGrade, setEditTargetGrade] = useState(account.targetGrade || '17.50');
  const [editBio, setEditBio] = useState(account.bio || '');
  const [editNote, setEditNote] = useState(account.note || '');

  useEffect(() => {
    setEditName(account.name);
    setEditUsername(account.username);
    setEditWilaya(account.wilaya || 'الجزائر العاصمة');
    setEditTargetGrade(account.targetGrade || '17.50');
    setEditBio(account.bio || '');
    setEditNote(account.note || '');
  }, [account.name, account.username, account.wilaya, account.targetGrade, account.bio, account.note]);

  const [copiedId, setCopiedId] = useState(false);
  const [copiedUsername, setCopiedUsername] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [displayNameSaved, setDisplayNameSaved] = useState(false);

  // 2. Real Friends list from Firestore
  const [friends, setFriends] = useState<RealFriend[]>(() => {
    const saved = localStorage.getItem('taleb_real_friends');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Filter out legacy dummy mock friends and pre-UID cached records
          return parsed.filter((f) => f.id !== 'friend-1' && f.id !== 'friend-2' && Boolean(f.uid));
        }
      } catch {}
    }
    return [];
  });

  // 3. Friend Requests list (Incoming & Outgoing tracked with onSnapshot)
  const [incomingRequests, setIncomingRequests] = useState<RealFriendRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<RealFriendRequest[]>([]);
  const [searchFriendInput, setSearchFriendInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<FirestoreStudentProfile | null>(null);
  const [searchError, setSearchError] = useState('');
  const [sendSuccessMsg, setSendSuccessMsg] = useState('');

  // 4. Study Groups State
  const [groups, setGroups] = useState<RealStudyGroup[]>(() => {
    const saved = localStorage.getItem('taleb_study_groups');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((g) => g.id !== 'group-default-1');
        }
      } catch {}
    }
    return [];
  });

  // Confirmation states for delete/leave actions (no window.confirm in iframe)
  const [confirmDeleteFriendId, setConfirmDeleteFriendId] = useState<string | null>(null);
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(null);
  const [confirmLeaveGroupId, setConfirmLeaveGroupId] = useState<string | null>(null);

  // Create Group Form Modal / View State
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupSubject, setNewGroupSubject] = useState('الرياضيات والعلوم الفيزيائية');
  const [newGroupGoal, setNewGroupGoal] = useState('');
  const [newGroupEmoji, setNewGroupEmoji] = useState('🏆');
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>([]);
  const [groupFormError, setGroupFormError] = useState('');

  // Active Group Chat View
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [groupChatMessageInput, setGroupChatMessageInput] = useState('');

  // Privacy & Safety State (Blocked Users, Reports, Delete Account)
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserRecord[]>([]);
  const [myReports, setMyReports] = useState<SafetyReportRecord[]>([]);
  const [confirmDeleteAccountStep, setConfirmDeleteAccountStep] = useState<0 | 1 | 2>(0);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteAccountResult, setDeleteAccountResult] = useState<string | null>(null);

  // Sync personal account to Firestore on change (deduplicated inside syncStudentProfile)
  useEffect(() => {
    if (account.studentId) {
      try {
        localStorage.setItem('taleb_user_account', JSON.stringify(account));
      } catch {}
      syncStudentProfile(account)
        .then((resolvedId) => {
          if (resolvedId && resolvedId !== account.studentId) {
            const nextAcc = { ...account, studentId: resolvedId };
            setAccount(nextAcc);
            try {
              localStorage.setItem('taleb_user_account', JSON.stringify(nextAcc));
            } catch {}
            onUpdateAccount?.(nextAcc);
          }
        })
        .catch(() => {});
    }
  }, [account]);

  // Realtime onSnapshot Listeners for Friends, Requests, Study Groups, Blocked Users & My Reports
  useEffect(() => {
    if (!account.studentId) return;

    // 1) Friends listener
    const unsubFriends = subscribeToFriendsList(account.studentId, (list) => {
      setFriends(list);
      try {
        localStorage.setItem('taleb_real_friends', JSON.stringify(list));
      } catch {}
    });

    // 2) Bi-directional Friend requests listener
    const unsubRequests = subscribeToFriendRequests(
      account.studentId,
      ({ incoming, outgoing, newAcceptedNotification }) => {
        setIncomingRequests(incoming.filter((r) => r.status === 'pending'));
        setOutgoingRequests(outgoing);

        if (newAcceptedNotification) {
          soundEngine.playSuccessPing();
          setSendSuccessMsg(
            `🎉 قبل الطالب [${newAcceptedNotification.name}] (${newAcceptedNotification.studentId}) طلب صداقتك! أنتم الآن أصدقاء.`
          );
          setTimeout(() => setSendSuccessMsg(''), 6000);
        }
      }
    );

    // 3) Study groups listener
    const unsubGroups = subscribeToStudyGroups(account.studentId, (userGroups) => {
      setGroups(userGroups);
      setActivityMetric('groupsJoined', userGroups.length, 'max');
      try {
        localStorage.setItem('taleb_study_groups', JSON.stringify(userGroups));
      } catch {}
    });

    // 4) Blocked users listener
    const unsubBlocked = subscribeToBlockedUsers((list) => setBlockedUsers(list));

    // 5) My reports listener
    const unsubReports = subscribeToMyReports((list) => setMyReports(list));

    return () => {
      unsubFriends();
      unsubRequests();
      unsubGroups();
      unsubBlocked();
      unsubReports();
    };
  }, [account.studentId]);

  if (!isOpen) return null;

  // Copy Student ID
  const handleCopyId = () => {
    navigator.clipboard.writeText(account.studentId);
    setCopiedId(true);
    soundEngine.playSuccessPing();
    setTimeout(() => setCopiedId(false), 2500);
  };

  // Copy Username
  const handleCopyUsername = () => {
    navigator.clipboard.writeText(account.username);
    setCopiedUsername(true);
    soundEngine.playSuccessPing();
    setTimeout(() => setCopiedUsername(false), 2500);
  };

  // Share Profile Card Link / Text
  const handleShareProfile = () => {
    const text = `🎓 بطاقة الطالب في تطبيق "طالب متفوّق" للبكالوريا:
• الاسم: ${account.name}
• معرف الطالب (ID): ${account.studentId}
• اسم الحساب: ${account.username}
• الشعبة: ${getStreamLabel(account.stream)}
• الولاية: ${account.wilaya}
أدخل الـ ID الخاص بي في خانة إضافة صديق لننشئ فوج دراسي معاً! 🚀`;
    navigator.clipboard.writeText(text);
    setCopiedShare(true);
    soundEngine.playSuccessPing();
    setTimeout(() => setCopiedShare(false), 3000);
  };

  // Save Account Profile
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    let formattedUsername = editUsername.trim();
    if (!formattedUsername.startsWith('@')) {
      formattedUsername = `@${formattedUsername}`;
    }

    const normalizedId = normalizeStudentId(account.studentId, currentAcademicYear);
    const updated: UserAccount = {
      ...account,
      studentId: normalizedId,
      name: editName.trim() || account.name,
      username: formattedUsername || account.username,
      academicYear: currentAcademicYear,
      stream: currentStream,
      wilaya: editWilaya.trim() || account.wilaya || 'الجزائر العاصمة',
      targetGrade: editTargetGrade.trim() || account.targetGrade || '17.50',
      bio: editBio.trim() || account.bio,
      note: editNote.trim() || account.note,
    };

    setAccount(updated);
    try {
      localStorage.setItem('taleb_user_account', JSON.stringify(updated));
      localStorage.setItem('taleb_nickname', updated.name);
    } catch {}
    syncStudentProfile(updated).catch(() => {});
    if (onUpdateAccount) {
      onUpdateAccount(updated);
    }
    setIsEditingAccount(false);
    soundEngine.playSuccessPing();
  };

  // Dedicated helper to immediately correct studentId to active academic year (e.g. BAC-2027)
  const handleFixStudentIdToActiveYear = async () => {
    const fixedId = normalizeStudentId(account.studentId, currentAcademicYear);
    const updated: UserAccount = {
      ...account,
      studentId: fixedId,
      academicYear: currentAcademicYear,
    };
    setAccount(updated);
    try {
      localStorage.setItem('taleb_user_account', JSON.stringify(updated));
    } catch {}
    try {
      await syncStudentProfile(updated);
    } catch {}
    if (onUpdateAccount) {
      onUpdateAccount(updated);
    }
    soundEngine.playSuccessPing();
    setDisplayNameSaved(true);
    setTimeout(() => setDisplayNameSaved(false), 3000);
  };

  // Direct quick update for account display name (يظهر للجميع)
  const handleUpdateDisplayName = async (newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const normalizedId = normalizeStudentId(account.studentId, currentAcademicYear);
    const updated: UserAccount = {
      ...account,
      studentId: normalizedId,
      name: trimmed,
      academicYear: currentAcademicYear,
    };
    setAccount(updated);
    setEditName(trimmed);
    try {
      localStorage.setItem('taleb_user_account', JSON.stringify(updated));
      localStorage.setItem('taleb_nickname', trimmed);
    } catch {}
    try {
      await syncStudentProfile(updated);
    } catch {}
    if (onUpdateAccount) {
      onUpdateAccount(updated);
    }
    setDisplayNameSaved(true);
    soundEngine.playSuccessPing();
    setTimeout(() => setDisplayNameSaved(false), 3500);
  };

  // Real Search by ID or Username (No fake accounts created!)
  const handleSearchFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawInput = searchFriendInput.trim();
    if (!rawInput) return;

    setSearchError('');
    setSearchResult(null);
    setSendSuccessMsg('');
    setIsSearching(true);

    try {
      const student = await searchRealStudent(rawInput);
      if (!student) {
        setSearchError(
          'لم يتم العثور على أي طالب بهذا المعرف (ID) أو اسم المستخدم في قاعدة البيانات. تأكد من صحة المعرف من زميلك، وتأكد أنه فتح التطبيق وسجل دخوله.'
        );
        return;
      }

      if (student.studentId.toUpperCase() === account.studentId.toUpperCase()) {
        setSearchError('هذا هو معرف حسابك الشخصي!');
        return;
      }

      if (friends.some((f) => f.studentId?.toUpperCase() === student.studentId.toUpperCase())) {
        setSearchError('هذا الطالب موجود بالفعل في قائمة أصدقائك!');
        return;
      }

      setSearchResult(student);
    } catch (err: any) {
      setSearchError('حدث خطأ أثناء البحث، يرجى المحاولة ثانية.');
    } finally {
      setIsSearching(false);
    }
  };

  // Send friend request to discovered real student
  const handleSendRequestToFound = async () => {
    if (!searchResult) return;
    setIsSearching(true);
    try {
      const res = await sendRealFriendRequest(account, searchResult);
      if (res.success) {
        setSendSuccessMsg(res.message);
        setSearchResult(null);
        setSearchFriendInput('');
        soundEngine.playSuccessPing();
      } else {
        setSearchError(res.message);
      }
    } catch (err: any) {
      setSearchError(err?.message || 'تعذر إرسال الطلب');
    } finally {
      setIsSearching(false);
    }
  };

  // Accept incoming friend request
  const handleAcceptRequest = async (req: RealFriendRequest) => {
    soundEngine.playSuccessPing();
    await respondToRealFriendRequest(req, 'accepted', account);
    setSendSuccessMsg(`تم قبول طلب الصداقة مع ${req.senderName}! أنتم الآن أصدقاء.`);
    setTimeout(() => setSendSuccessMsg(''), 4000);
  };

  // Decline incoming friend request
  const handleDeclineRequest = async (req: RealFriendRequest) => {
    await respondToRealFriendRequest(req, 'declined', account);
  };

  // Remove Friend without window.confirm
  const handleRemoveFriend = async (friendUid: string, friendKey: string) => {
    try {
      if (friendUid) {
        await removeFriendFromDb(friendUid);
      }
      setFriends((prev) =>
        prev.filter((f) => f.uid !== friendUid && f.studentId !== friendKey && f.id !== friendKey)
      );
      setConfirmDeleteFriendId(null);
    } catch (err) {
      console.error('Failed to remove friend:', err);
    }
  };

  // Handle Create Group Submit
  const handleCreateGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) {
      setGroupFormError('يرجى كتابة اسم المجموعة');
      return;
    }
    setGroupFormError('');

    const myUid = auth.currentUser?.uid;
    const selectedMembers = friends
      .filter(
        (f) =>
          Boolean(f.uid) &&
          f.uid !== myUid &&
          (selectedFriendIds.includes(f.id) ||
            (f.studentId && selectedFriendIds.includes(f.studentId)))
      )
      .map((f) => ({
        id: f.id,
        uid: f.uid,
        studentId: f.studentId,
        username: f.username,
        name: f.name,
        role: 'member' as const,
      }));

    const memberUids = Array.from(
      new Set([myUid, ...selectedMembers.map((m) => m.uid)].filter((u): u is string => Boolean(u)))
    );

    const newGroup: RealStudyGroup = {
      id: `group-${Date.now()}`,
      creatorUid: myUid,
      memberUids,
      name: `${newGroupName.trim()} ${newGroupEmoji}`,
      emoji: newGroupEmoji,
      subject: newGroupSubject,
      goal:
        newGroupGoal.trim() || 'المراجعة الشاملة ومساعدة بعضنا لنيل البكالوريا بمعدل ممتاز',
      stream: currentStream,
      createdAt: new Date().toLocaleDateString('ar-DZ'),
      progressPercent: 0,
      members: [
        {
          id: 'me',
          uid: myUid,
          studentId: account.studentId,
          username: account.username,
          name: account.name,
          role: 'creator',
        },
        ...selectedMembers,
      ],
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderUid: myUid,
          senderStudentId: account.studentId,
          senderUsername: account.username,
          senderName: account.name,
          text: `مرحباً بالجميع في فوج "${newGroupName}"! هيا نبدأ التحدي والمراجعة بقوة ونحقق هدفنا إن شاء الله 🎯`,
          timestamp: new Date().toLocaleTimeString('ar-DZ', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ],
    };

    try {
      await createStudyGroupInDb(newGroup);
      setGroups((prev) => [newGroup, ...prev.filter((g) => g.id !== newGroup.id)]);
      setIsCreatingGroup(false);
      setNewGroupName('');
      setNewGroupGoal('');
      setSelectedFriendIds([]);
      setActiveGroupId(newGroup.id);
      soundEngine.playSuccessPing();
    } catch (err: any) {
      setGroupFormError(err?.message || 'تعذر إنشاء الفوج، تأكد من أن الأعضاء المحددين أصدقاء مقبولون.');
    }
  };

  // Send Message in Active Group Chat (Permanently saved to Firestore)
  const handleSendGroupMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupChatMessageInput.trim() || !activeGroupId) return;

    const myUid = auth.currentUser?.uid;
    const newMsg = {
      id: `msg-${Date.now()}`,
      senderUid: myUid,
      senderStudentId: account.studentId,
      senderUsername: account.username,
      senderName: account.name,
      text: groupChatMessageInput.trim(),
      createdAt: new Date(),
      timestamp: new Date().toLocaleTimeString('ar-DZ', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setGroups((prev) =>
      prev.map((g) => {
        if (g.id === activeGroupId) {
          return {
            ...g,
            messages: [...g.messages, newMsg],
          };
        }
        return g;
      })
    );

    setGroupChatMessageInput('');
    soundEngine.playSuccessPing();

    await sendStudyGroupMessageInDb(activeGroupId, newMsg);
  };

  // Delete Group without window.confirm (creator only)
  const handleDeleteGroup = async (groupId: string) => {
    try {
      await deleteStudyGroupInDb(groupId);
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      if (activeGroupId === groupId) setActiveGroupId(null);
      setConfirmDeleteGroupId(null);
    } catch (err) {
      console.error('Failed to delete study group:', err);
    }
  };

  // Self-Leave Group without window.confirm (non-creator member only)
  const handleLeaveGroup = async (groupId: string) => {
    try {
      await leaveStudyGroupInDb(groupId);
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      if (activeGroupId === groupId) setActiveGroupId(null);
      setConfirmLeaveGroupId(null);
      soundEngine.playSoftClick();
    } catch (err) {
      console.error('Failed to leave study group:', err);
    }
  };

  const activeGroup = groups.find((g) => g.id === activeGroupId);

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-3xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-5 sm:p-7 pb-10 space-y-5 my-auto max-h-[92vh] overflow-y-auto flex flex-col">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-2xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-stone-800 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-teal-500 to-emerald-600 flex items-center justify-center text-white shadow-lg shadow-teal-500/20 shrink-0">
            <IdCard className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
              <span>بطاقة الطالب، معرف الـ <bdi>ID</bdi> وأفواج الدراسة 🎓</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5">
              معرف فريد (<bdi>ID</bdi>) حقيقي خاص بك، طلبات صداقة فورية متزامنة، ومحادثات محفوظة دائماً في قاعدة البيانات.
            </p>
          </div>
        </div>

        {/* Navigation Tabs — wrapped cleanly so Privacy & Admin always stay inside the container */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch gap-1.5 p-1.5 bg-slate-100 dark:bg-stone-800/80 rounded-2xl border border-slate-200/80 dark:border-stone-700/60 overflow-hidden">
          <button
            type="button"
            onClick={() => {
              setActiveTab('profile');
              setActiveGroupId(null);
              setIsCreatingGroup(false);
            }}
            className={`sm:flex-1 min-w-[120px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer text-center ${
              activeTab === 'profile'
                ? 'bg-teal-600 text-white shadow-md'
                : 'text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            <User className="w-4 h-4 shrink-0" />
            <span className="truncate">بطاقتي ومعرف الـ <bdi>ID</bdi></span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('friends');
              setActiveGroupId(null);
              setIsCreatingGroup(false);
            }}
            className={`sm:flex-1 min-w-[120px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer text-center ${
              activeTab === 'friends'
                ? 'bg-teal-600 text-white shadow-md'
                : 'text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span className="truncate">الأصدقاء ({friends.length})</span>
            {incomingRequests.length > 0 && (
              <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full animate-pulse shrink-0">
                {incomingRequests.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('groups');
              setActiveGroupId(null);
              setIsCreatingGroup(false);
            }}
            className={`sm:flex-1 min-w-[110px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer text-center ${
              activeTab === 'groups'
                ? 'bg-teal-600 text-white shadow-md'
                : 'text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span className="truncate">الأفواج ({groups.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('privacy');
              setActiveGroupId(null);
              setIsCreatingGroup(false);
            }}
            className={`sm:flex-1 min-w-[120px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer text-center ${
              activeTab === 'privacy'
                ? 'bg-rose-600 text-white shadow-md'
                : 'text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span className="truncate">الخصوصية والأمان</span>
          </button>

          {isCurrentUserAdmin() && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('admin');
                setActiveGroupId(null);
                setIsCreatingGroup(false);
              }}
              className={`col-span-2 sm:col-span-1 sm:flex-1 min-w-[120px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer text-center ${
                activeTab === 'admin'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span className="truncate">إدارة البلاغات</span>
            </button>
          )}
        </div>

        {/* TAB 1: PERSONAL PROFILE & STUDENT ID CARD */}
        {activeTab === 'profile' && (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {/* Quick Display Name Change Card (اسم الحساب الذي يظهر للجميع) */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-50 to-emerald-50 dark:from-stone-850 dark:to-teal-950/40 border border-teal-200 dark:border-teal-800 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-teal-600 text-white flex items-center justify-center font-bold text-xs">
                    ✏️
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-slate-800 dark:text-white">
                      تغيير اسم الحساب (يظهر للجميع)
                    </h4>
                    <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-stone-400">
                      اسمك الرسمي المعروض للزملاء، في الأفواج، الشات وبطاقتك الدراسية.
                    </p>
                  </div>
                </div>
                {displayNameSaved && (
                  <span className="px-2.5 py-1 rounded-xl bg-emerald-500 text-white text-[11px] font-black animate-bounce shadow-sm">
                    تم الحفظ بنجاح! ✅
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="اكتب اسم حسابك الجديد هنا..."
                  className="flex-1 text-xs sm:text-sm font-bold rounded-xl border border-teal-300 dark:border-stone-700 bg-white dark:bg-stone-800 p-2.5 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500 shadow-xs"
                />
                <button
                  type="button"
                  onClick={() => handleUpdateDisplayName(editName)}
                  disabled={!editName.trim() || editName.trim() === account.name}
                  className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-black text-xs transition cursor-pointer shrink-0 shadow-md shadow-teal-500/20 flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>حفظ الاسم 💾</span>
                </button>
              </div>
            </div>
            {/* Official Student ID Highlight Card */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-900 via-slate-900 to-emerald-950 border border-teal-500/40 p-5 sm:p-6 text-white shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-teal-400 to-emerald-500 text-slate-950 font-black text-2xl flex items-center justify-center shadow-lg shadow-teal-500/30 shrink-0">
                    {account.name.charAt(0) || 'ط'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-extrabold text-base sm:text-lg text-white">
                        {account.name}
                      </h3>
                      <button
                        onClick={() => {
                          setEditName(account.name);
                          setEditUsername(account.username);
                          setEditWilaya(account.wilaya);
                          setEditTargetGrade(account.targetGrade);
                          setEditBio(account.bio || '');
                          setIsEditingAccount(true);
                        }}
                        className="px-2 py-0.5 rounded-lg bg-teal-500/25 hover:bg-teal-500/40 text-teal-200 hover:text-white border border-teal-400/30 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                        title="تغيير اسم الحساب الذي يظهر للجميع"
                      >
                        <Edit3 className="w-3 h-3 text-teal-300" />
                        <span>تغيير اسم الحساب (يظهر للجميع) ✏️</span>
                      </button>
                    </div>
                    <p className="text-xs text-teal-200/80 mt-0.5">
                      {account.wilaya} •{' '}
                      {currentAcademicYear === '1as' ? (
                        <>الأولى ثانوي (<bdi>1AS</bdi>)</>
                      ) : currentAcademicYear === '2as' ? (
                        <>الثانية ثانوي (<bdi>2AS</bdi>)</>
                      ) : (
                        'بكالوريا 2027'
                      )}{' '}
                      • {streamInfo.name}
                      {currentStream === 'tech_math' && (
                        <span className="mr-1 font-bold text-amber-300">
                          ({TECH_MATH_BRANCHES[techBranch || 'methods']?.shortName || 'هندسة طرائق'})
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleShareProfile}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{copiedShare ? 'تم نسخ البطاقة! ✅' : 'مشاركة بطاقتي'}</span>
                  </button>
                </div>
              </div>

              {/* ID Badge Box */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-black/30 border border-teal-500/30 flex flex-col justify-between gap-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] text-teal-300 font-bold block uppercase tracking-wider">
                          معرف الطالب الرسمي (<bdi>Student ID</bdi>)
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          {currentAcademicYear === '3as_bac' ? 'سنة البكالوريا 2027 🎓' : currentYearInfo?.shortName}
                        </span>
                      </div>
                      <span className="text-base sm:text-lg font-mono font-black text-white tracking-wider block mt-0.5">
                        {account.studentId}
                      </span>
                    </div>
                    <button
                      onClick={handleCopyId}
                      className="p-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/40 text-teal-300 border border-teal-400/30 transition cursor-pointer shrink-0"
                      title="نسخ المعرف"
                    >
                      {copiedId ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* If studentId had an old year prefix (e.g. 1AS, 2AS, 2025) while student is in baccalaureate */}
                  {!isStudentIdMatchingYear(account.studentId, currentAcademicYear) && (
                    <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-amber-200 font-bold">
                        ⚠️ المعرف يحمل سنة مختلفة عن البكالوريا
                      </span>
                      <button
                        type="button"
                        onClick={handleFixStudentIdToActiveYear}
                        className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-[10px] transition cursor-pointer flex items-center gap-1 shadow-sm shrink-0"
                      >
                        <span>تصحيح إلى <bdi>BAC-2027</bdi> 🔄</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-2xl bg-black/30 border border-teal-500/30 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] text-teal-300 font-bold block uppercase tracking-wider">
                      اسم المستخدم (<bdi>Username</bdi>)
                    </span>
                    <span className="text-base sm:text-lg font-mono font-black text-white tracking-wider">
                      {account.username}
                    </span>
                  </div>
                  <button
                    onClick={handleCopyUsername}
                    className="p-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/40 text-teal-300 border border-teal-400/30 transition cursor-pointer shrink-0"
                    title="نسخ اسم الحساب"
                  >
                    {copiedUsername ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {account.bio && (
                <p className="text-xs text-teal-100/90 italic bg-white/5 p-2.5 rounded-xl border border-white/10">
                  "{account.bio}"
                </p>
              )}
            </div>

            {/* Public Student Card Preview (كما تظهر للآخرين في المنصة) */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-stone-800">
                <span className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                  <IdCard className="w-4 h-4 text-teal-600" />
                  بطاقة الطالب كما تظهر للآخرين في الشات والتقييمات 🪪
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold border border-emerald-500/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  حساب حقيقي موثق 🇩🇿
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-800/60 border border-slate-100 dark:border-stone-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 block">المستوى والشعبة الرسمية:</span>
                  <div className="font-extrabold text-slate-800 dark:text-white">
                    {currentAcademicYear === '4am_bem' ? (
                      <>التعليم المتوسط (<bdi>4AM BEM</bdi>)</>
                    ) : currentAcademicYear === '1as' ? (
                      <>الأولى ثانوي (<bdi>1AS</bdi>)</>
                    ) : currentAcademicYear === '2as' ? (
                      <>الثانية ثانوي (<bdi>2AS</bdi>)</>
                    ) : (
                      <>بكالوريا (السنة 3 ثانوي <bdi>3AS</bdi>)</>
                    )}{' '}
                    • {streamInfo.name}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-800/60 border border-slate-100 dark:border-stone-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 block">الولاية والموقع:</span>
                  <div className="font-extrabold text-slate-800 dark:text-white">
                    📍 ولاية {account.wilaya || 'الجزائر العاصمة'} 🇩🇿
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-800/60 border border-slate-100 dark:border-stone-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 block">المعدل المستهدف في البكالوريا:</span>
                  <div className="font-extrabold text-amber-600 dark:text-amber-400 font-mono text-sm">
                    🎯 {account.targetGrade || '17.50'} / 20.00
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-800/60 border border-slate-100 dark:border-stone-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 block">شعار وملاحظة الطالب:</span>
                  <div className="font-bold text-slate-700 dark:text-stone-300 italic break-words whitespace-normal">
                    «{account.note || account.bio || 'العزيمة تصنع المستحيل ونيل الامتياز!'}»
                  </div>
                </div>
              </div>
            </div>

            {/* Edit Profile Form */}
            {isEditingAccount && (
              <form
                onSubmit={handleSaveProfile}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-stone-800/40 border border-slate-200 dark:border-stone-800 space-y-3 animate-in fade-in"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white">
                    تعديل البيانات الشخصية الشاملة
                  </h4>
                  <button
                    type="button"
                    onClick={() => setIsEditingAccount(false)}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    إلغاء
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-300 mb-1">
                      الاسم الكامل أو اللقب الدراسي
                    </label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full text-xs rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-300 mb-1">
                      اسم المستخدم (<bdi>@username</bdi>)
                    </label>
                    <input
                      type="text"
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value)}
                      className="w-full text-xs font-mono rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-300 mb-1">
                      الولاية
                    </label>
                    <input
                      type="text"
                      value={editWilaya}
                      onChange={(e) => setEditWilaya(e.target.value)}
                      placeholder="الجزائر العاصمة، وهران، قسنطينة..."
                      className="w-full text-xs rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-300 mb-1">
                      المعدل المستهدف
                    </label>
                    <input
                      type="text"
                      value={editTargetGrade}
                      onChange={(e) => setEditTargetGrade(e.target.value)}
                      placeholder="18.00"
                      className="w-full text-xs font-mono rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-300 mb-1">
                    شعار وملاحظة الطالب (تظهر للآخرين في الشات والتقييمات)
                  </label>
                  <input
                    type="text"
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="شعارك الدراسي: العزيمة تصنع المستحيل..."
                    className="w-full text-xs rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-300 mb-1">
                    عبارة التحفيز أو الهدف
                  </label>
                  <input
                    type="text"
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    placeholder="هدفي الامتياز في البكالوريا إن شاء الله..."
                    className="w-full text-xs rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>حفظ البيانات وتحديثها في قاعدة البيانات</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* TAB 2: REAL FRIENDS & INCOMING/OUTGOING REQUESTS */}
        {activeTab === 'friends' && (
          <div className="flex-1 overflow-y-auto space-y-5 pr-1">
            {/* Real Search Box */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-stone-800/40 border border-slate-200 dark:border-stone-800 space-y-3">
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white">
                  البحث عن زميل وإرسال طلب صداقة حقيقي
                </h4>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-stone-400">
                أدخل رقم معرف زميلك (مثال:{' '}
                <span className="font-mono text-teal-600 dark:text-teal-400 font-bold">
                  <bdi>BAC-2027-4102</bdi>
                </span>
                ) أو اسم حسابه للبحث عنه في قاعدة البيانات وإرسال طلب معلق فورياً:
              </p>

              <form onSubmit={handleSearchFriend} className="flex items-center gap-2">
                <input
                  type="text"
                  value={searchFriendInput}
                  onChange={(e) => setSearchFriendInput(e.target.value)}
                  placeholder="اكتب رقم الـ ID أو @username..."
                  className="flex-1 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                />
                <button
                  type="submit"
                  disabled={!searchFriendInput.trim() || isSearching}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold transition shadow-sm cursor-pointer shrink-0"
                >
                  {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>بحث</span>
                </button>
              </form>

              {/* Error if not found (No fake accounts!) */}
              {searchError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{searchError}</span>
                </div>
              )}

              {/* Discovered Real Student Card */}
              {searchResult && (
                <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/50 border border-teal-300 dark:border-teal-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-500 to-emerald-600 text-white font-bold flex items-center justify-center shadow-sm">
                      {searchResult.name.charAt(0)}
                    </div>
                    <div>
                      <h5 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
                        <span>{searchResult.name}</span>
                        <span className="text-[10px] font-mono bg-white dark:bg-stone-800 px-1.5 py-0.5 rounded border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300">
                          {searchResult.studentId}
                        </span>
                      </h5>
                      <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5">
                        {searchResult.username}{searchResult.wilaya ? ` • ${searchResult.wilaya}` : ''} • {getStreamLabel(searchResult.stream)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSendRequestToFound}
                    disabled={isSearching}
                    className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer shrink-0"
                  >
                    <SendHorizontal className="w-4 h-4" />
                    <span>إرسال طلب الصداقة 🚀</span>
                  </button>
                </div>
              )}

              {sendSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{sendSuccessMsg}</span>
                </div>
              )}
            </div>

            {/* SECTION: PENDING INCOMING REQUESTS */}
            {incomingRequests.length > 0 && (
              <div className="space-y-2.5 p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                    <Inbox className="w-4 h-4 text-amber-600" />
                    <span>طلبات الصداقة الواردة المعلقة ({incomingRequests.length})</span>
                  </h4>
                  <span className="text-[10px] text-amber-700 dark:text-amber-400 font-mono">
                    بانتظار موافقتك
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {incomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-3 rounded-2xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-stone-850 shadow-sm flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <h5 className="font-bold text-slate-800 dark:text-white break-words whitespace-normal">
                          {req.senderName}
                        </h5>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className="text-[10px] font-mono font-bold text-teal-600">
                            {req.senderId}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {req.senderUsername}
                          </span>
                          {req.senderStream && (
                            <span className="text-[10px] text-slate-500 dark:text-stone-400">
                              • {getStreamLabel(req.senderStream)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAcceptRequest(req)}
                          className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] transition shadow-sm cursor-pointer flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>قبول</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeclineRequest(req)}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          title="رفض الطلب"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SECTION: OUTGOING REQUESTS STATUS */}
            {outgoingRequests.filter((r) => r.status === 'pending').length > 0 && (
              <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-stone-800/30 border border-slate-200 dark:border-stone-800 text-xs">
                <h5 className="font-bold text-slate-700 dark:text-stone-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-teal-600" />
                  <span>
                    طلبات صداقة أرسلتها وبانتظار رد الزملاء (
                    {outgoingRequests.filter((r) => r.status === 'pending').length})
                  </span>
                </h5>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {outgoingRequests
                    .filter((r) => r.status === 'pending')
                    .map((r) => (
                      <div
                        key={r.id}
                        className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-[11px] flex items-center gap-2 shrink-0"
                      >
                        <span className="font-bold text-slate-800 dark:text-white">{r.name}</span>
                        <span className="text-[10px] font-mono text-teal-600">[{r.studentId}]</span>
                        {r.receiverStream && (
                          <span className="text-[10px] text-slate-500 dark:text-stone-400">
                            ({getStreamLabel(r.receiverStream)})
                          </span>
                        )}
                        <span className="text-[10px] text-amber-500 font-bold">قيد الانتظار ⏳</span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* SECTION: CONFIRMED FRIENDS LIST */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-teal-600" />
                  <span>قائمة أصدقائي الحقيقيين ({friends.length})</span>
                </h4>
                <span className="text-[10px] text-slate-400">حسابات حقيقية مؤكدة ومعرف الـ <bdi>ID</bdi></span>
              </div>

              {friends.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-50 dark:bg-stone-800/20 text-center space-y-2 border border-dashed border-slate-200 dark:border-stone-800">
                  <p className="text-xs text-slate-400">
                    لا يوجد أصدقاء بعد. ابحث عن زميلك برقم الـ <bdi>ID</bdi> أو اسم حسابه لإرسال طلب صداقة حقيقي ومشاركته المذاكرة!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {friends.map((f) => (
                    <div
                      key={f.id}
                      className="p-3.5 rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-800 flex items-center justify-between gap-3 text-xs shadow-sm hover:border-teal-500/40 transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-500 to-emerald-600 text-white font-bold flex items-center justify-center text-sm shadow-sm shrink-0">
                          {f.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <h5 className="font-bold text-slate-800 dark:text-white break-words whitespace-normal">{f.name}</h5>
                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            {f.studentId && (
                              <span className="text-[10px] font-mono font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.2 rounded border border-emerald-200 dark:border-emerald-800">
                                {f.studentId}
                              </span>
                            )}
                            <span className="text-[10px] text-teal-600 dark:text-teal-400 font-mono">
                              {f.username}
                            </span>
                            {f.stream && (
                              <span className="text-[10px] text-slate-500 dark:text-stone-400">
                                • {getStreamLabel(f.stream)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {confirmDeleteFriendId === (f.uid || f.studentId || f.id) ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleRemoveFriend(f.uid || '', f.studentId || f.id)}
                            className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] transition cursor-pointer"
                          >
                            تأكيد الحذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteFriendId(null)}
                            className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-stone-700 text-slate-700 dark:text-stone-300 font-bold text-[10px] cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteFriendId(f.uid || f.studentId || f.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                          title="حذف من الأصدقاء"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: STUDY GROUPS */}
        {activeTab === 'groups' && (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {/* Active Group Chat View */}
            {activeGroup ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveGroupId(null)}
                      className="p-1.5 rounded-xl bg-white dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200 cursor-pointer"
                      title="العودة لكل المجموعات"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <div>
                      <h4 className="font-extrabold text-sm sm:text-base text-slate-800 dark:text-white flex items-center gap-2 flex-wrap">
                        <span>{activeGroup.name}</span>
                        <span className="text-xs font-normal text-teal-600 dark:text-teal-400 font-mono">
                          ({activeGroup.members.length} أعضاء)
                        </span>
                        {activeGroup.stream && (
                          <span className="text-[10px] bg-white/70 dark:bg-stone-800 text-teal-700 dark:text-teal-300 font-bold px-2 py-0.5 rounded-full border border-teal-200 dark:border-teal-800">
                            {getStreamLabel(activeGroup.stream)}
                          </span>
                        )}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5 break-words whitespace-normal">
                        🎯 الهدف: {activeGroup.goal}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {activeGroup.creatorUid === auth.currentUser?.uid ? (
                      confirmDeleteGroupId === activeGroup.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteGroup(activeGroup.id)}
                            className="px-2.5 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition cursor-pointer"
                          >
                            تأكيد حذف الفوج ⚠️
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteGroupId(null)}
                            className="px-2 py-1 rounded-xl bg-slate-200 dark:bg-stone-700 text-slate-700 dark:text-stone-300 font-bold text-xs cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteGroupId(activeGroup.id)}
                          className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition cursor-pointer"
                          title="حذف المجموعة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )
                    ) : auth.currentUser?.uid ? (
                      confirmLeaveGroupId === activeGroup.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleLeaveGroup(activeGroup.id)}
                            className="px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition cursor-pointer"
                          >
                            تأكيد المغادرة
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmLeaveGroupId(null)}
                            className="px-2 py-1 rounded-xl bg-slate-200 dark:bg-stone-700 text-slate-700 dark:text-stone-300 font-bold text-xs cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmLeaveGroupId(activeGroup.id)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold transition cursor-pointer"
                          title="مغادرة الفوج"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>مغادرة الفوج</span>
                        </button>
                      )
                    ) : null}
                  </div>
                </div>

                {/* Members with ID Badges */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                  <span className="text-[11px] font-bold text-slate-400 shrink-0">الأعضاء:</span>
                  {activeGroup.members.map((m, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-stone-800 border border-slate-200 dark:border-stone-700 shrink-0"
                    >
                      <span className="w-5 h-5 rounded-full bg-teal-600 text-white font-bold flex items-center justify-center text-[10px]">
                        {m.name.charAt(0)}
                      </span>
                      <span className="font-bold text-slate-700 dark:text-stone-200">{m.name}</span>
                      {m.studentId && (
                        <span className="text-[9px] font-mono text-emerald-500 font-bold">
                          [{m.studentId}]
                        </span>
                      )}
                      {m.role === 'creator' && (
                        <span className="text-[9px] bg-amber-500/20 text-amber-500 px-1 rounded-md font-bold">
                          قائد
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Group Chat Messages Box (Permanently stored in database) */}
                <div className="h-64 sm:h-72 overflow-y-auto p-4 rounded-2xl bg-slate-50 dark:bg-stone-800/40 border border-slate-200 dark:border-stone-800 space-y-3">
                  {activeGroup.messages.length === 0 ? (
                    <div className="text-center py-10 text-xs text-slate-400">
                      لا توجد رسائل بعد في هذا الفوج. ابدأ المحادثة الآن!
                    </div>
                  ) : (
                    activeGroup.messages.map((msg) => {
                      const currentUid = auth.currentUser?.uid;
                      const isMe = msg.senderUid && currentUid
                        ? msg.senderUid === currentUid
                        : msg.senderUsername === account.username;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMe ? 'items-start' : 'items-end'}`}
                        >
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-1 px-1">
                            <span className="font-bold text-teal-600 dark:text-teal-400">
                              {msg.senderName}
                            </span>
                            <span>• {formatChatMessageTime(msg.createdAt, msg.timestamp)}</span>
                          </div>
                          <div
                            className={`p-3 rounded-2xl text-xs sm:text-sm max-w-[85%] leading-relaxed ${
                              isMe
                                ? 'bg-teal-600 text-white rounded-tr-sm'
                                : 'bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-slate-800 dark:text-stone-100 rounded-tl-sm'
                            }`}
                          >
                            {msg.text}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Send Message Input */}
                <form onSubmit={handleSendGroupMessage} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={groupChatMessageInput}
                    onChange={(e) => setGroupChatMessageInput(e.target.value)}
                    placeholder="اكتب رسالة لأعضاء الفوج (تمرين، سؤال، تشجيع)..."
                    className="flex-1 text-xs sm:text-sm rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 px-4 py-3 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <button
                    type="submit"
                    disabled={!groupChatMessageInput.trim()}
                    className="p-3 rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold transition shadow-md shadow-teal-500/20 cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            ) : isCreatingGroup ? (
              /* Create New Study Group Form */
              <form
                onSubmit={handleCreateGroupSubmit}
                className="space-y-4 p-5 rounded-2xl bg-slate-50 dark:bg-stone-800/40 border border-slate-200 dark:border-stone-800 animate-in fade-in"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-stone-700">
                  <h4 className="font-extrabold text-sm sm:text-base text-slate-800 dark:text-white flex items-center gap-2">
                    <FolderPlus className="w-5 h-5 text-teal-600" />
                    <span>إنشاء فوج دراسي جديد مع أصدقائي 🎯</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingGroup(false);
                      setGroupFormError('');
                    }}
                    className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>

                {groupFormError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{groupFormError}</span>
                    </div>
                    <button type="button" onClick={() => setGroupFormError('')} className="text-rose-500 hover:text-rose-700 cursor-pointer">✕</button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                      اسم الفوج / المجموعة *
                    </label>
                    <input
                      type="text"
                      required
                      value={newGroupName}
                      onChange={(e) => {
                        setNewGroupName(e.target.value);
                        if (groupFormError) setGroupFormError('');
                      }}
                      placeholder="مثال: فوج المتفوقين في الفيزياء..."
                      className="w-full text-xs font-medium rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2.5 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                      المادة أو التخصص
                    </label>
                    <select
                      value={newGroupSubject}
                      onChange={(e) => setNewGroupSubject(e.target.value)}
                      className="w-full text-xs font-medium rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2.5 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="الرياضيات والعلوم الفيزيائية">الرياضيات والعلوم الفيزيائية</option>
                      <option value="علوم الطبيعة والحياة">علوم الطبيعة والحياة</option>
                      <option value="الفلسفة والأدب العربي">الفلسفة والأدب العربي</option>
                      <option value="التاريخ والجغرافيا والشريعة">التاريخ والجغرافيا والشريعة</option>
                      <option value="مراجعة شاملة لجميع المواد">مراجعة شاملة لجميع المواد</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                    الهدف المشترك للفوج
                  </label>
                  <input
                    type="text"
                    value={newGroupGoal}
                    onChange={(e) => setNewGroupGoal(e.target.value)}
                    placeholder="مثال: إنهاء 5 مواضيع بكالوريا سابقة قبل نهاية هذا الأسبوع"
                    className="w-full text-xs font-medium rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2.5 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                {/* Choose Emoji */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                    شعار المجموعة:
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {['📐', '🔬', '🏆', '💡', '⚡', '🎒', '📚', '🎯'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setNewGroupEmoji(em)}
                        className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center transition cursor-pointer ${
                          newGroupEmoji === em
                            ? 'bg-teal-600 text-white ring-2 ring-teal-400'
                            : 'bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 hover:bg-slate-100'
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Select Members */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-stone-300">
                    حدد الأصدقاء الذين تريد ضمهم إلى الفوج: ({selectedFriendIds.length} محددون)
                  </label>

                  {friends.length === 0 ? (
                    <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs">
                      ليس لديك أصدقاء مضافون بعد! انتقل إلى تبويب "الأصدقاء والطلبات" وأدخل الـ <bdi>ID</bdi> الخاص بهم لضمهم لهذا الفوج.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto p-1">
                      {friends.map((f) => {
                        const isChecked = selectedFriendIds.includes(f.studentId || f.id);
                        return (
                          <div
                            key={f.id}
                            onClick={() => {
                              const targetKey = f.studentId || f.id;
                              setSelectedFriendIds((prev) =>
                                isChecked
                                  ? prev.filter((id) => id !== targetKey)
                                  : [...prev, targetKey]
                              );
                            }}
                            className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition ${
                              isChecked
                                ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500'
                                : 'bg-white dark:bg-stone-800 border-slate-200 dark:border-stone-700'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-7 h-7 rounded-lg bg-teal-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                                {f.name.charAt(0)}
                              </span>
                              <div className="min-w-0">
                                <span className="font-bold text-xs text-slate-800 dark:text-white block break-words whitespace-normal">
                                  {f.name}
                                </span>
                                <span className="text-[10px] text-emerald-600 font-mono block">
                                  {f.studentId}
                                </span>
                              </div>
                            </div>
                            {isChecked ? (
                              <CheckSquare className="w-4 h-4 text-teal-600" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-stone-700">
                  <button
                    type="button"
                    onClick={() => setIsCreatingGroup(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-200 cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-md shadow-teal-500/20 cursor-pointer"
                  >
                    <FolderPlus className="w-4 h-4" />
                    <span>تأكيد وإنشاء الفوج الدراسي 🚀</span>
                  </button>
                </div>
              </form>
            ) : (
              /* Groups List View */
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-extrabold text-sm sm:text-base text-slate-800 dark:text-white">
                      أفواج الدراسة المشتركة
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-stone-400">
                      مجموعات خاصة بك وبأصدقائك المضافين بالـ <bdi>ID</bdi>، محفوظة دائماً في قاعدة البيانات.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCreatingGroup(true)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-md shadow-teal-500/20 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إنشاء فوج جديد</span>
                  </button>
                </div>

                {groups.length === 0 ? (
                  <div className="p-8 rounded-3xl bg-slate-50 dark:bg-stone-800/40 border border-slate-200 dark:border-stone-800 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 mx-auto flex items-center justify-center text-2xl">
                      🎓
                    </div>
                    <h5 className="font-extrabold text-sm text-slate-700 dark:text-stone-200">
                      لم تنشئ أي فوج دراسي بعد
                    </h5>
                    <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                      أنشئ الآن فوجاً دراسياً وضم أصدقاءك بالـ <bdi>ID</bdi> لمشاركة الأسئلة، تنظيم جلسات دراسة جماعية، ونيل أعلى معدل في البكالوريا معاً!
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsCreatingGroup(true)}
                      className="px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold transition hover:bg-teal-700 cursor-pointer"
                    >
                      إنشاء أول فوج دراسي الآن
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {groups.map((grp) => (
                      <div
                        key={grp.id}
                        className="p-4 rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-850 shadow-sm space-y-3 hover:border-teal-500/50 transition"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <span className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 text-2xl flex items-center justify-center border border-teal-200 dark:border-teal-800 shrink-0">
                              {grp.emoji}
                            </span>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h5 className="font-extrabold text-sm text-slate-800 dark:text-white">
                                  {grp.name}
                                </h5>
                                <span className="text-[10px] bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-bold px-2 py-0.5 rounded-full border border-teal-200 dark:border-teal-800">
                                  {grp.subject}
                                </span>
                                {grp.stream && (
                                  <span className="text-[10px] bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 font-bold px-2 py-0.5 rounded-full border border-slate-200 dark:border-stone-700">
                                    {getStreamLabel(grp.stream)}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5 break-words whitespace-normal">
                                🎯 {grp.goal}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center">
                            <button
                              type="button"
                              onClick={() => setActiveGroupId(grp.id)}
                              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>محادثة الفوج ({grp.messages.length})</span>
                            </button>
                            {grp.creatorUid === auth.currentUser?.uid ? (
                              confirmDeleteGroupId === grp.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteGroup(grp.id)}
                                    className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] transition cursor-pointer"
                                  >
                                    تأكيد الحذف
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteGroupId(null)}
                                    className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-stone-700 text-slate-700 dark:text-stone-300 font-bold text-[10px] cursor-pointer"
                                  >
                                    إلغاء
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteGroupId(grp.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                                  title="حذف الفوج"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )
                            ) : auth.currentUser?.uid ? (
                              confirmLeaveGroupId === grp.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleLeaveGroup(grp.id)}
                                    className="px-2 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] transition cursor-pointer"
                                  >
                                    تأكيد المغادرة
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmLeaveGroupId(null)}
                                    className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-stone-700 text-slate-700 dark:text-stone-300 font-bold text-[10px] cursor-pointer"
                                  >
                                    إلغاء
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmLeaveGroupId(grp.id)}
                                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[11px] font-bold transition cursor-pointer"
                                  title="مغادرة الفوج"
                                >
                                  <LogOut className="w-3.5 h-3.5" />
                                  <span>مغادرة الفوج</span>
                                </button>
                              )
                            ) : null}
                          </div>
                        </div>

                        {/* Members in group */}
                        <div className="pt-2 border-t border-slate-100 dark:border-stone-800 flex items-center justify-between text-xs text-slate-500 dark:text-stone-400">
                          <div className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-teal-600" />
                            <span>الأعضاء ({grp.members.length}):</span>
                            <span className="font-medium text-slate-700 dark:text-stone-300">
                              {grp.members.map((m) => m.name).join('، ')}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400">{grp.createdAt}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PRIVACY, BLOCKED USERS, REPORTS & ACCOUNT DELETION */}
        {activeTab === 'privacy' && (
          <div className="flex-1 overflow-y-auto space-y-5 pr-1 text-right">
            {/* Blocked Users Section */}
            <div className="p-4 sm:p-5 rounded-3xl bg-slate-50 dark:bg-stone-850 border border-slate-200 dark:border-stone-800 space-y-3">
              <div className="flex items-center gap-2">
                <Ban className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  المستخدمون المحظورون ({blockedUsers.length})
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-stone-400">
                لا يمكن للمستخدم المحظور إرسال طلب صداقة لك أو مراسلتك، وتُخفى رسائله وتقييماته عنك تلقائياً.
              </p>

              {blockedUsers.length === 0 ? (
                <div className="p-4 rounded-2xl bg-white dark:bg-stone-900 border border-dashed border-slate-300 dark:border-stone-700 text-center text-xs text-slate-400">
                  لا يوجد أي مستخدم في قائمة الحظر حالياً.
                </div>
              ) : (
                <div className="space-y-2">
                  {blockedUsers.map((b) => (
                    <div
                      key={b.blockedUid}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {b.blockedName || 'مستخدم محظور'}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          {b.blockedStudentId || b.blockedUid.slice(0, 12)}
                          {b.reason ? ` • ${b.reason}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await unblockUser(b.blockedUid);
                            soundEngine.playSoftClick();
                          } catch {}
                        }}
                        className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shrink-0 cursor-pointer transition"
                      >
                        إلغاء الحظر
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* My Submitted Reports */}
            <div className="p-4 sm:p-5 rounded-3xl bg-slate-50 dark:bg-stone-850 border border-slate-200 dark:border-stone-800 space-y-3">
              <div className="flex items-center gap-2">
                <Flag className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  بلاغاتي المرسلة ({myReports.length})
                </h3>
              </div>

              {myReports.length === 0 ? (
                <div className="p-4 rounded-2xl bg-white dark:bg-stone-900 border border-dashed border-slate-300 dark:border-stone-700 text-center text-xs text-slate-400">
                  لم تُرسل أي بلاغات أمان بعد.
                </div>
              ) : (
                <div className="space-y-2">
                  {myReports.map((rep) => {
                    const statusMap: Record<string, { label: string; cls: string }> = {
                      open: { label: 'قيد الانتظار', cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30' },
                      reviewed: { label: 'قيد المراجعة', cls: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30' },
                      resolved: { label: 'تمت المعالجة', cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
                      dismissed: { label: 'مُغلق', cls: 'bg-slate-500/10 text-slate-600 dark:text-stone-400 border-slate-500/30' },
                    };
                    const st = statusMap[rep.status] || statusMap.open;
                    return (
                      <div
                        key={rep.id}
                        className="p-3 rounded-2xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {rep.targetName ? `${rep.targetName} — ` : ''}
                            {rep.reason}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${st.cls}`}>
                            {st.label}
                          </span>
                        </div>
                        {rep.details && (
                          <p className="text-[11px] text-slate-500 dark:text-stone-400">{rep.details}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Danger Zone: Delete Account & Data */}
            <div className="p-4 sm:p-5 rounded-3xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-3">
              <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <h3 className="text-sm font-black">
                  حذف حسابي وجميع بياناتي نهائياً
                </h3>
              </div>
              <p className="text-xs text-rose-800/80 dark:text-rose-200/80 leading-relaxed">
                سيؤدي هذا الإجراء إلى حذف بطاقتك الطلابية، ملفك الخاص، صداقاتك، ملاحظاتك وإنجازاتك السحابية والمحلية، وجدولك الزمني وتقييماتك ومحاولة حذف حساب المصادقة. لا يمكن التراجع عن هذا الإجراء.
              </p>

              {deleteAccountResult && (
                <div className="p-3 rounded-2xl bg-white dark:bg-stone-900 border border-emerald-300 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {deleteAccountResult}
                </div>
              )}

              {confirmDeleteAccountStep === 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAccountStep(1)}
                  className="px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center gap-2 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>طلب حذف الحساب والبيانات</span>
                </button>
              )}

              {confirmDeleteAccountStep === 1 && (
                <div className="p-3 rounded-2xl bg-white dark:bg-stone-900 border border-rose-300 dark:border-rose-800 space-y-2.5">
                  <p className="text-xs font-extrabold text-rose-700 dark:text-rose-300">
                    تأكيد نهائي: هل أنت متأكد أنك تريد حذف حسابك «{account.name}» ({account.studentId}) وكل بياناتك نهائياً؟
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isDeletingAccount}
                      onClick={async () => {
                        setIsDeletingAccount(true);
                        try {
                          const res = await deleteMyAccountData(account.studentId);
                          const msg = res.requiresRecentLogin
                            ? 'تم حذف بياناتك السحابية والمحلية. لإكمال حذف حساب المصادقة، يرجى إعادة تسجيل الدخول ثم المحاولة مجدداً.'
                            : 'تم حذف حسابك وجميع بياناتك بنجاح. سيتم تحديث الصفحة الآن.';
                          setDeleteAccountResult(msg);
                          setConfirmDeleteAccountStep(2);
                          setTimeout(() => {
                            window.location.reload();
                          }, 2200);
                        } catch {
                          setDeleteAccountResult('حدث خطأ أثناء الحذف، يرجى المحاولة مجدداً.');
                        } finally {
                          setIsDeletingAccount(false);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                    >
                      {isDeletingAccount ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      <span>نعم، احذف حسابي نهائياً</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAccountStep(0)}
                      className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-stone-700 text-slate-700 dark:text-stone-200 text-xs font-bold cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: ADMIN MODERATION PANEL (Verified Admin Only) */}
        {activeTab === 'admin' && isCurrentUserAdmin() && (
          <div className="flex-1 overflow-y-auto pr-1">
            <AdminModerationPanel />
          </div>
        )}

        {/* Centered Developer Footer */}
        <div className="pt-3 border-t border-slate-100 dark:border-stone-800 text-center">
          <p className="text-[11px] font-bold text-slate-500 dark:text-stone-400">
            تطوير وتصميم المبرمج{' '}
            <span dir="ltr" className="font-black text-teal-700 dark:text-teal-300 tracking-wide">
              <bdi>MOHAMED AMIN</bdi>
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};
