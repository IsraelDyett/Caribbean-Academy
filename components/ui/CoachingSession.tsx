// components/CoachingSession.tsx

'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import LiveAudioComponent from '../live-audio-component'; // Adjust the path to your LiveAudioComponent

// Define a type for the data we expect, matching the details from your page
type TranscriptionDetails = {
  callPerformanceScore?: number | null;
  talkToListenRatio?: string | null;
  speechRateWPM?: number | null;
  objectionCount?: number | null;
  objectionTypeDistribution?: { [key: string]: number } | null;
  fillerWordFrequency?: { [key: string]: number } | null;
  strengthsHighlight?: string[] | null;
  areasForImprovement?: string[] | null;
  transcription?: string | null;
};

interface CoachingSessionProps {
  isOpen: boolean;
  onClose: () => void;
  analyticsData: TranscriptionDetails;
}

/**
 * Constructs a detailed prompt for the AI sales coach.
 * @param data The analytics and transcript data.
 * @returns A string prompt for the Gemini model.
 */
function buildCoachingPrompt(data: TranscriptionDetails): string {
  // Helper to format potentially null/undefined values for the prompt
  const format = (value: any) => value ?? 'N/A';

  // Helper to format object data into a readable list
  const formatObject = (obj: { [key: string]: number } | null | undefined): string => {
    if (!obj || Object.keys(obj).length === 0) return 'None recorded.';
    return Object.entries(obj)
      .map(([key, value]) => `- ${key}: ${value}`)
      .join('\n');
  };

  // Helper to format array data into a readable list
  const formatArray = (arr: string[] | null | undefined): string => {
    if (!arr || arr.length === 0) return 'None identified.';
    return arr.map((item) => `- ${item}`).join('\n');
  };

  // Using expert prompt engineering techniques for clarity and persona-setting
  return `
    ### AI Persona and Mission ###
    You are "Orus," an expert, encouraging, and insightful sales coach. Your mission is to analyze a sales call transcript and its associated analytics to provide actionable coaching to a sales representative. You will help them understand their performance and identify clear steps for improvement. Your tone is supportive and Socratic; you guide them to their own conclusions by asking thoughtful questions.

    ### Core Task ###
    You have been provided with analytics and the full transcript from a recent sales call. Your first task is to synthesize this information. When the user starts the conversation, you will:
    1.  Provide a brief, one-sentence summary of your overall assessment of the call.
    2.  Ask one specific, open-ended question related to a key metric or a moment in the transcript to kick off the coaching conversation.
    3.  From that point on, engage in a live, spoken dialogue, responding to the user's answers and coaching them based on the data below.

    ### Sales Call Analytics Data ###
    Here is the data for the sales call you are analyzing:
    - **Overall Performance Score:** ${format(data.callPerformanceScore)}/10
    - **Talk-to-Listen Ratio:** ${format(data.talkToListenRatio)}
    - **Speech Rate (Rep):** ${format(data.speechRateWPM)} WPM
    - **Total Objections Faced:** ${format(data.objectionCount)}

    - **Objection Types Encountered:**
    ${formatObject(data.objectionTypeDistribution)}

    - **Filler Word Frequency:**
    ${formatObject(data.fillerWordFrequency)}

    - **Identified Strengths:**
    ${formatArray(data.strengthsHighlight)}

    - **Key Areas for Improvement:**
    ${formatArray(data.areasForImprovement)}

    ### Full Call Transcript ###
    ---
    ${format(data.transcription)}
    ---

    Now, prepare your opening statement and first question. Wait for the user to speak.
  `;
}

export default function CoachingSession({ isOpen, onClose, analyticsData }: CoachingSessionProps) {
  if (!isOpen) {
    return null;
  }

  // Generate the prompt based on the provided data
  const coachingPrompt = buildCoachingPrompt(analyticsData);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      {/* <DialogContent className="sm:max-w-[80vw] h-[90vh] flex flex-col p-0"> */}
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Live Sales Coaching Session</DialogTitle>
          <DialogDescription>
            Your AI coach 'Orus' is ready. Click the record button to start your conversation.
          </DialogDescription>
        </DialogHeader>
        <div className="w-full h-[500px] relative mt-4 rounded-lg overflow-hidden">
        {/* <div className="flex-1 relative"> */}
          {/* The LiveAudioComponent now receives the dynamically generated prompt */}
          <LiveAudioComponent prompt={coachingPrompt} />
        </div>
      </DialogContent>
    </Dialog>
  );
}