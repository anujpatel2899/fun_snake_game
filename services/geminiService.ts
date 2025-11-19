import { GoogleGenAI, Type } from "@google/genai";
import { FoodType, SageFeedback } from '../types';

const OFFLINE_QUOTES = [
  { minScore: 0, mood: 'grumpy', messages: ["My crows are heavier than your harvest.", "Is that all? The worms eat more than that.", "Pathetic. Even the dirt is disappointed."] },
  { minScore: 50, mood: 'wise', messages: ["A humble start. The oak grows from a small nut.", "Slow and steady. But mostly slow.", "Not bad, little crawler. Not bad."] },
  { minScore: 100, mood: 'happy', messages: ["Now that is a harvest worth watching!", "Look at you go! The fields are singing!", "Bountiful! simply bountiful!"] },
  { minScore: 200, mood: 'surprised', messages: ["By the seasons! I've never seen such appetite!", "Incredible! You eat like a tractor!", "A legendary feast! The crows are jealous!"] }
];

const getRandomOfflineQuote = (score: number): SageFeedback => {
  // Find the appropriate category based on score
  const category = [...OFFLINE_QUOTES].reverse().find(q => score >= q.minScore) || OFFLINE_QUOTES[0];
  const randomMsg = category.messages[Math.floor(Math.random() * category.messages.length)];
  
  return {
    message: randomMsg,
    mood: category.mood as 'happy' | 'grumpy' | 'wise' | 'surprised'
  };
};

export const getSageFeedback = async (
  apiKey: string,
  score: number, 
  harvestLog: Record<FoodType, number>
): Promise<SageFeedback> => {
  // 1. Offline/No-Key Mode
  if (!apiKey) {
    // Simulate a tiny delay to feel like "thinking"
    await new Promise(resolve => setTimeout(resolve, 600));
    return getRandomOfflineQuote(score);
  }

  // 2. Online AI Mode
  try {
    const ai = new GoogleGenAI({ apiKey });
    
    const harvestSummary = Object.entries(harvestLog)
      .filter(([_, count]) => count > 0)
      .map(([type, count]) => `${count} ${type.toLowerCase()}`)
      .join(', ');

    const prompt = `
      You are a wise, slightly quirky old Scarecrow overlooking a farm. 
      A player (a caterpillar) just finished a game.
      
      Stats:
      - Score: ${score}
      - Harvested: ${harvestSummary || "nothing at all"}
      
      Generate a VERY SHORT (max 2 sentences) comment about their performance. 
      Be funny, cryptic, or encouraging.
      Also pick a mood for yourself: 'happy', 'grumpy', 'wise', or 'surprised'.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            message: { type: Type.STRING },
            mood: { 
              type: Type.STRING, 
              enum: ['happy', 'grumpy', 'wise', 'surprised'] 
            }
          },
          required: ['message', 'mood']
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No response text");
    
    return JSON.parse(jsonText) as SageFeedback;

  } catch (error) {
    console.error("Gemini Error (Falling back to offline mode):", error);
    return getRandomOfflineQuote(score);
  }
};