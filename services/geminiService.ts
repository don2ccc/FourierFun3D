import { GoogleGenAI } from "@google/genai";
import { WaveType } from "../types";

const SYSTEM_PROMPT = `
You are a fun, enthusiastic math teacher explaining Fourier Series to a student. 
Keep your explanations short (under 70 words), engaging, and easy to visualize. 
Use emojis. 
If asked about "Gibbs Phenomenon", explain it simply: "Math struggles to jump instantly! Even with many circles, it overshoots the sharp corner."
`;

export const explainWave = async (waveType: WaveType, terms: number, context?: string): Promise<string> => {
  if (!process.env.API_KEY) {
    return "API Key missing! I can't explain without my brain. 🧠";
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    let prompt = `
      The student is currently looking at a 3D visualization of a ${waveType} wave being built by ${terms} rotating circles (terms).
    `;

    if (context === 'GIBBS') {
      prompt += `
        The student has activated "Gibbs Phenomenon Mode". They see the square wave approximation overshooting the corners.
        Explain WHY this "ear" or overshoot happens at the discontinuity, even with many terms. Keep it simple.
      `;
    } else {
      prompt += `
        Explain why the shape looks like this with ${terms} terms. 
        If terms is low (1-3), explain why it looks rounded/imperfect.
        If terms is high (10+), explain why it looks sharper.
      `;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
      }
    });

    return response.text || "Hmm, I'm lost for words! Try again.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Oops! My math brain is offline temporarily. 🔌";
  }
};