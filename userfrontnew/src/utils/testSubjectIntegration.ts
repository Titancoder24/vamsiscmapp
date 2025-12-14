/**
 * Test script to verify subject integration in student frontend
 * This can be run in the browser console to test the subject service
 */

import { subjectService } from '../services/subjectService';

export const testSubjectIntegration = async () => {
  
  try {
    // Test 1: Get active subjects
    const subjects = await subjectService.getActiveSubjects();
    
    // Test 2: Get default subject
    const defaultSubject = subjectService.getDefaultSubject();
    
    // Test 3: Test fallback subjects
    const fallbackSubjects = subjectService.getFallbackSubjects();
    
    return {
      success: true,
      activeSubjects: subjects.length,
      fallbackSubjects: fallbackSubjects.length,
      defaultSubject: defaultSubject.code
    };
    
  } catch (error) {
    console.error('❌ Subject integration test failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
};

// Auto-run test if this module is imported
if (typeof window !== 'undefined') {
}
