import type { AIFeedbackProvider, AppDatabase, StudentProfile } from '../types/models';
import { saveSchoolState, saveStudentState } from './cloudApi';

export interface CloudSyncAdapter {
  mode: 'local' | 'cloudflare';
  syncStudentState(student: StudentProfile, explicitStudentId?: string): Promise<boolean>;
  syncSchoolState(db: AppDatabase): Promise<boolean>;
}

export const cloudflareAdapter: CloudSyncAdapter = {
  mode: 'cloudflare',
  async syncStudentState(student, explicitStudentId) {
    try {
      await saveStudentState(student, explicitStudentId);
      return true;
    } catch {
      return false;
    }
  },
  async syncSchoolState(db) {
    try {
      await saveSchoolState({
        assignments: db.assignments,
        teacherVouchers: db.teacherVouchers,
        ulpanGroups: db.ulpanGroups,
        ulpanBonuses: db.ulpanBonuses,
        coordinationNotes: db.coordinationNotes,
        ulpanWorksheets: db.ulpanWorksheets,
        storyConfig: db.storyConfig,
        classPointAwards: db.classPointAwards || [],
      });
      return true;
    } catch {
      return false;
    }
  },
};

/**
 * Phase-2 AI stub ready for Gemini Live / Gemini API audio & writing feedback
 * without breaking any student data or component contracts.
 */
export const phase2AIStub: AIFeedbackProvider = {
  isAvailable() {
    return false;
  },
  async evaluateReadingAloud() {
    throw new Error('AI speech feedback is disabled in current release.');
  },
  async reviewFreeWriting() {
    throw new Error('AI writing feedback is disabled in current release.');
  },
};
