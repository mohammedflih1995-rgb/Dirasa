export type AcademicYearType =
  | '3as_bac' // بكالوريا (السنة الثالثة ثانوي)
  | '2as' // الثانية ثانوي
  | '1as' // الأولى ثانوي
  | '4am_bem'; // شهادة التعليم المتوسط (BEM)

export interface AcademicYearInfo {
  id: AcademicYearType;
  name: string;
  shortName: string;
  badge: string;
  description: string;
}

export type StreamType =
  | 'scientific' // علوم تجريبية
  | 'math' // رياضيات
  | 'tech_math' // تقني رياضي
  | 'management' // تسيير واقتصاد
  | 'literature' // آداب وفلسفة
  | 'languages' // لغات أجنبية
  | 'middle_school'; // التعليم المتوسط BEM

export type TechEngineeringBranch =
  | 'civil' // هندسة مدنية
  | 'mechanical' // هندسة ميكانيكية
  | 'electrical' // هندسة كهربائية
  | 'methods'; // هندسة طرائق

export interface TechEngineeringBranchInfo {
  id: TechEngineeringBranch;
  name: string;
  shortName: string;
  icon: string;
  description: string;
  color: string;
}

export interface StreamInfo {
  id: StreamType;
  name: string;
  shortName: string;
  badge: string;
  color: string;
  bgLight: string;
  keySubjects: string[];
}

export interface TeacherPersona {
  id: string;
  name: string;
  subject: string;
  title: string;
  avatar: string;
  tagline: string;
  streams: StreamType[];
  specialty: string;
}

export interface TeacherNotification {
  id: string;
  teacherId: string;
  teacherName: string;
  avatar: string;
  message: string;
  time: string;
  isRead: boolean;
  actionSubject?: string;
}

export interface CompanionNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  createdAt?: number; // طابع زمني حقيقي بالمللي ثانية للترتيب الصحيح
  isRead: boolean;
  type?:
    | 'checkin'
    | 'match'
    | 'pomodoro'
    | 'tip'
    | 'official'
    | 'group'
    | 'message'
    | 'friend_request'
    | 'reminder'
    | 'spaced_repetition'
    | 'motivation';
  senderName?: string;
  senderAvatar?: string;
  targetFriendUid?: string;
  targetGroupId?: string;
  actionLabel?: string;
  actionTab?: string;
  badgeText?: string;
  count?: number; // عدد التنبيهات المجمعة
  priority?: number; // درجة الأولوية القصوى
  sourceName?: string; // اسم الجهة الرسمية أو المصدر الموثوق
  sourceUrl?: string; // رابط الدليل والمصدر المباشر
  verifiedAt?: string; // تاريخ وساعة التحقق من الخبر
  evidenceUrls?: Array<{ title: string; url: string }>; // روابط الأدلة المرجعية من البحث الرسمي
  isTest?: boolean;
}

export interface PeerUser {
  id: string;
  name: string;
  avatar: string;
  stream: StreamType;
  wilaya: string;
  targetGrade: string;
  status: 'online' | 'studying' | 'offline';
  bio: string;
  isFriend?: boolean;
  requestStatus?: 'none' | 'sent' | 'received' | 'accepted';
}

export interface FriendRequest {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  wilaya: string;
  stream: StreamType;
  targetGrade: string;
  sentAt: string;
  note?: string;
}

export interface GroupMember {
  id: string;
  name: string;
  avatar: string;
  wilaya: string;
  stream: StreamType;
  role: 'leader' | 'member';
  status: 'online' | 'studying' | 'offline';
}

export interface GroupMessage {
  id: string;
  groupId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  text: string;
  timestamp: string;
  isGoalAnnouncement?: boolean;
}

export interface StudyGroup {
  id: string;
  name: string;
  goal: string; // الهدف الدراسي المحدد للجروب
  subject: string;
  stream: StreamType;
  creatorId: string;
  creatorName: string;
  membersCount: number;
  maxMembers: number;
  progressPercent: number; // نسبة إنجاز الهدف المشترك
  description: string;
  members: GroupMember[];
  isJoined?: boolean;
}

export interface PeerMessage {
  id: string;
  senderId: string; // 'me' or peerUser.id
  text: string;
  timestamp: string;
}

export interface UserAccount {
  id: string;
  studentId: string; // e.g. BAC-2027-4819 or DZ-8492
  name: string;
  username: string; // e.g. @taleb_bac
  academicYear?: AcademicYearType;
  stream: StreamType;
  techBranch?: TechEngineeringBranch;
  wilaya: string;
  targetGrade: string;
  bio?: string;
  note?: string; // ملاحظة / شعار الطالب الشخصي
}

export interface RealFriend {
  id: string;
  uid?: string;
  studentId?: string;
  username: string;
  name: string;
  stream: StreamType;
  wilaya: string;
  targetGrade?: string;
  addedAt: string;
}

export interface RealFriendRequest {
  id: string;
  senderUid?: string;
  receiverUid?: string;
  senderId?: string;
  senderUsername?: string;
  senderName?: string;
  senderStream?: StreamType;
  senderWilaya?: string;
  receiverId?: string;
  receiverUsername?: string;
  receiverName?: string;
  receiverStream?: StreamType;
  receiverWilaya?: string;
  username: string;
  studentId?: string;
  name: string;
  direction: 'sent' | 'received';
  status: 'pending' | 'accepted' | 'declined';
  date: string;
  updatedAt?: string;
}

export interface RealStudyGroup {
  id: string;
  creatorUid?: string;
  memberUids?: string[];
  name: string;
  emoji: string;
  subject: string;
  goal: string;
  stream: StreamType;
  createdAt: string;
  progressPercent: number;
  members: Array<{
    id: string;
    uid?: string;
    studentId?: string;
    username: string;
    name: string;
    role: 'creator' | 'member';
  }>;
  messages: Array<{
    id: string;
    senderUid?: string;
    senderStudentId?: string;
    senderUsername: string;
    senderName: string;
    text: string;
    timestamp: string;
    createdAt?: any;
    audioUrl?: string;
    audioDuration?: number;
    imageUrl?: string;
    links?: string[];
    isEdited?: boolean;
  }>;
}

export interface CurriculumLesson {
  id: string;
  title: string;
  keyConcepts: string[];
}

export interface CurriculumUnit {
  id: string;
  title: string;
  unitNumber: number;
  description: string;
  isImportantInBac?: boolean;
  lessons: CurriculumLesson[];
}

export interface CurriculumSubject {
  id: string;
  name: string;
  coefficient: number;
  icon: string;
  color: string;
  bgLight: string;
  units: CurriculumUnit[];
}

export interface StreamCurriculum {
  stream: StreamType;
  streamName: string;
  subjects: CurriculumSubject[];
}

export interface ResourceFile {
  id: string;
  title: string;
  stream: StreamType[];
  academicYears?: AcademicYearType[];
  subject: string;
  year?: string;
  fileType: 'pdf' | 'summary' | 'exam' | 'solution';
  size: string;
  downloadUrl: string;
  description: string;
  verifiedOfficial?: boolean;
  contentSnippet?: string;
  fullContent?: string;
  modelSolutions?: string;
  examTips?: string;
  safeDownload?: boolean;
}

export interface VideoLesson {
  id: string;
  title: string;
  teacherName: string;
  subject: string;
  youtubeId: string;
  duration: string;
  stream: StreamType[];
  views?: string;
  category: 'lesson' | 'exercises' | 'exam_tips' | 'summary';
  description: string;
  customThumbnail?: string;
}

export interface ScheduleSlot {
  id: string;
  day: 'السبت' | 'الأحد' | 'الإثنين' | 'الثلاثاء' | 'الأربعاء' | 'الخميس' | 'الجمعة';
  time: string;
  subject: string;
  topic: string;
  color: string;
  isCompleted?: boolean;
  alarmEnabled?: boolean;
  sessionType?: 'exercise' | 'memorization' | 'revision' | 'exam';
  notes?: string;
}

export interface TaskItem {
  id: string;
  title: string;
  subject: string;
  priority: 'high' | 'medium' | 'low';
  estimatedPomodoros: number;
  completedPomodoros: number;
  isCompleted: boolean;
  dueDate?: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizData {
  title: string;
  questions: QuizQuestion[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

