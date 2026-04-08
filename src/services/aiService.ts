import { GoogleGenAI, Type } from "@google/genai";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export async function getMovieRecommendations(watchHistory: any[], favorites: any[], allMovies: any[]) {
  if (!ai) {
    console.warn("Gemini API key not configured. AI recommendations disabled.");
    return [];
  }
  
  if (watchHistory.length === 0 && favorites.length === 0) return [];

  const prompt = `
    Based on the user's watch history:
    ${JSON.stringify(watchHistory.slice(-5))}
    
    And their favorite movies:
    ${JSON.stringify(favorites.slice(-5))}
    
    Suggest 5 movies from this list that the user might enjoy:
    ${JSON.stringify(allMovies.map(m => ({ id: m.id, title: m.title, overview: m.overview, genre_ids: m.genre_ids })))}
    
    Return only the movie IDs in a JSON array.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("AI Recommendation Error:", error);
    return [];
  }
}
