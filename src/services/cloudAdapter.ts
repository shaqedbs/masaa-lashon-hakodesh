import type { AIFeedbackProvider, AppDatabase } from '../types/models';

export interface CloudSyncAdapter {
  mode: 'local' | 'firebase';
  loadDatabase(): Promise<AppDatabase | null>;
  saveDatabase(db: AppDatabase): Promise<void>;
}

export const localCloudAdapter: CloudSyncAdapter = {
  mode: 'local',
  async loadDatabase() {
    return null; // Handled directly by dataStore localStorage
  },
  async saveDatabase() {
    // No-op in pilot local persistence; ready to swap in Firestore doc writes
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
    throw new Error('AI speech feedback is disabled in Milestone 1 (zero runtime cost mode).');
  },
  async reviewFreeWriting() {
    throw new Error('AI writing feedback is disabled in Milestone 1 (zero runtime cost mode).');
  },
};
