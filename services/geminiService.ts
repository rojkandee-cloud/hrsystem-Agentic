
import { GoogleGenAI, Type, FunctionDeclaration, GenerateContentResponse } from "@google/genai";
import { FirestoreDoc, GeminiInsight } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const optimizeDataForAI = (data: any): any => {
  if (Array.isArray(data)) {
    return data.map(item => optimizeDataForAI(item));
  } else if (typeof data === 'object' && data !== null) {
    const newData: any = {};
    for (const key in data) {
      if (key.toLowerCase().includes('image') || key.toLowerCase().includes('signature') || key.toLowerCase().includes('qrcode')) {
         newData[key] = "[Removed for Privacy]";
      } else {
         newData[key] = optimizeDataForAI(data[key]);
      }
    }
    return newData;
  }
  return data;
};

// --- AI for LINE Communication ---
export const askAiForLineSharing = async (
  allCollections: Record<string, FirestoreDoc[]>, 
  question: string
): Promise<string> => {
  let contextString = "";
  for (const [colName, docs] of Object.entries(allCollections)) {
    const cleanDocs = optimizeDataForAI(docs.slice(0, 100)); 
    contextString += `\n--- Collection: ${colName} ---\n${JSON.stringify(cleanDocs)}\n`;
  }

  const prompt = `
    คุณคือ OpenClaw AI Expert ประจำระบบ FireView Intelligence
    หน้าที่ของคุณคือวิเคราะห์ข้อมูลฐานข้อมูลพนักงานและตอบคำถามเพื่อ "แชร์ลงกลุ่ม LINE"
    
    ข้อมูลดิบขององค์กร:
    ${contextString}
    
    คำสั่งจากผู้บริหาร: "${question}"
    
    กฎการตอบสำหรับ LINE:
    1. ใช้ภาษาไทยที่เป็นทางการแต่เป็นกันเอง (เช่น มี Emoji ประกอบที่เหมาะสม 📋, ✅, ⚠️)
    2. จัดรูปแบบข้อความให้น่าอ่านบนมือถือ (ใช้การเว้นบรรทัดและหัวข้อที่ชัดเจน)
    3. หากเป็นข้อมูลสถิติ ให้สรุปเป็นตัวเลขที่ชัดเจน
    4. สรุปตอนท้ายด้วยคำแนะนำเชิงบริหาร (Management Insight)
    5. ไม่ต้องใส่เครื่องหมาย Markdown ที่ซับซ้อน เช่น ตาราง (เพราะใน LINE แสดงผลลำบาก) ให้ใช้หัวข้อธรรมดา
    
    ตอบข้อความสรุปสำหรับส่งใน LINE เท่านั้น:
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 2000 }
      }
    });
    return response.text || "ไม่สามารถประมวลผลข้อมูลได้ในขณะนี้";
  } catch (error) {
    console.error(error);
    return "เกิดข้อผิดพลาดในการเชื่อมต่อกับ OpenClaw AI";
  }
};

// --- Image Analysis Functions ---
export const verifyIdentityMatch = async (portraitBase64: string, idCardBase64: string): Promise<{ match: boolean, confidence: number, reasoning: string }> => {
  const prompt = `
    ในฐานะผู้เชี่ยวชาญด้านพิสูจน์ตัวตน (Identity Verification Expert)
    กรุณาเปรียบเทียบใบหน้าในรูปถ่ายพนักงาน (Portrait) และรูปในบัตรประชาชน (ID Card)
    ตรวจสอบว่าเป็นบุคคลเดียวกันหรือไม่ โดยพิจารณาจากโครงสร้างใบหน้า
    ตอบกลับเป็น JSON เท่านั้น: { "match": boolean, "confidence": 0-100, "reasoning": "ภาษาไทย" }
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { inlineData: { data: portraitBase64.split(',')[1], mimeType: 'image/jpeg' } },
        { inlineData: { data: idCardBase64.split(',')[1], mimeType: 'image/jpeg' } },
        { text: prompt }
      ]
    },
    config: { responseMimeType: "application/json" }
  });

  return JSON.parse(response.text || '{}');
};

export const checkDocumentQuality = async (imageBase64: string, docType: string): Promise<{ quality: 'Pass' | 'Fail', suggestions: string[] }> => {
  const prompt = `
    ตรวจสอบคุณภาพของรูปถ่ายเอกสารประเภท: ${docType}
    พิจารณา:
    1. ความคมชัด (Blurriness)
    2. แสงสว่าง (Brightness)
    3. การจัดวาง (Alignment/Crop)
    4. ความครบถ้วนของข้อมูล
    ตอบกลับเป็น JSON: { "quality": "Pass/Fail", "suggestions": ["คำแนะนำภาษาไทย"] }
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { inlineData: { data: imageBase64.split(',')[1], mimeType: 'image/jpeg' } },
        { text: prompt }
      ]
    },
    config: { responseMimeType: "application/json" }
  });

  return JSON.parse(response.text || '{}');
};

export const getCoordinatesFromAddress = async (address: string): Promise<{ lat: number, lng: number }> => {
  const prompt = `ในฐานะผู้เชี่ยวชาญด้านภูมิศาสตร์และแผนที่ กรุณาระบุพิกัดละติจูด (lat) และลองจิจูด (lng) สำหรับที่อยู่นี้ในประเทศไทย: "${address}"
  หากไม่แน่ใจให้ระบุพิกัดที่ใกล้เคียงที่สุด
  ตอบกลับเป็น JSON: { "lat": number, "lng": number }`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: { 
      // Changed responseSchema type from STRING to OBJECT to correctly represent lat/lng
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          lat: { type: Type.NUMBER },
          lng: { type: Type.NUMBER }
        },
        required: ["lat", "lng"]
      }
    }
  });

  return JSON.parse(response.text || '{"lat": 13.7563, "lng": 100.5018}');
};

const updateEmployeeFieldTool: FunctionDeclaration = {
  name: 'updateEmployeeField',
  parameters: {
    type: Type.OBJECT,
    description: 'Update a specific field for an employee.',
    properties: {
      employeeId: { type: Type.STRING },
      fieldName: { type: Type.STRING },
      newValue: { type: Type.STRING }
    },
    required: ['employeeId', 'fieldName', 'newValue']
  }
};

export const askCrossCollectionQuestion = async (
  allCollections: Record<string, FirestoreDoc[]>, 
  question: string
): Promise<GenerateContentResponse> => {
  let contextString = "";
  for (const [colName, docs] of Object.entries(allCollections)) {
    const cleanDocs = optimizeDataForAI(docs.slice(0, 200)); 
    contextString += `\n--- Collection: ${colName} ---\n${JSON.stringify(cleanDocs)}\n`;
  }

  const prompt = `คุณคือ FireView Smart Agent v3.5.0 (OpenClaw Powered)\nข้อมูลองค์กรปัจจุบัน:\n${contextString}\nคำสั่งผู้ใช้งาน: "${question}"`;

  try {
    return await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        tools: [{ functionDeclarations: [updateEmployeeFieldTool] }],
        thinkingConfig: { thinkingBudget: 4000 }
      }
    });
  } catch (error) {
    throw error;
  }
};
