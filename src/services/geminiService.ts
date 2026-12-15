import { MarketplaceSkill, SkillCategory, SkillLevel } from '../types';

export interface SkillMatchSuggestionRequest {
  memberDepartment: string;
  goals: string[];
  preferredCategory?: SkillCategory;
  preferredLevel?: SkillLevel;
}

export interface GeminiAdvisorResult {
  configured: boolean;
  recommendedOfferIds: string[];
  message: string;
}

export interface GeminiSkillService {
  readonly isEnabled: boolean;
  suggestOffers(
    request: SkillMatchSuggestionRequest,
    availableOffers: MarketplaceSkill[]
  ): Promise<GeminiAdvisorResult>;
}

/**
 * Prepared service interface for future server-side Gemini AI integration
 * (via /api/ai/* proxy routes so API keys remain strictly server-side).
 *
 * Intentionally inactive in Step 3: does not make external API calls,
 * expose secrets, or generate fabricated AI responses.
 */
export const geminiSkillService: GeminiSkillService = {
  isEnabled: false,

  async suggestOffers(): Promise<GeminiAdvisorResult> {
    return {
      configured: false,
      recommendedOfferIds: [],
      message: 'AI skill matching will be enabled via server-side Gemini integration in a later step.',
    };
  },
};
