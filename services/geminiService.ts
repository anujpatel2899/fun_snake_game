import { GoogleGenAI, Type } from "@google/genai";
import { FoodType, SageFeedback } from '../types';

const apiKey = process.env.API_KEY;

export const getSageFeedback = async (
  score: number, 
  harvestLog: Record<FoodType, number>
): Promise<SageFeedback> => {
  if (!apiKey) {
    return {
      message: "I seem to have lost my voice... (API Key missing)",
      mood: 'surprised'
    };
  }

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
    console.error("Gemini Error:", error);
    return {
      message: "The wind is howling too loud, I can't speak right now.",
      mood: 'wise'
    };
  }
};
