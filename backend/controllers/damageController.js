import fs from "fs";
import path from "path";
import sharp from "sharp";
import Groq from "groq-sdk";
import DamageReport from "../models/damageReportModel.js";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const getBase64Image = async (filePath) => {
  // Read, resize and normalize the image using sharp
  const buffer = await sharp(filePath)
    .resize(800)
    .jpeg({ quality: 80 })
    .toBuffer();
  
  return `data:image/jpeg;base64,${buffer.toString("base64")}`;
};

export const analyzeDamage = async (req, res) => {
  console.log("analyzeDamage: Request received", req.body);
  try {
    const { booking_id } = req.body;
    
    if (!booking_id) {
      return res.status(400).json({ success: false, message: "booking_id is required" });
    }

    if (!req.files || !req.files["before_image"] || !req.files["after_image"]) {
      return res.status(400).json({ success: false, message: "Both before and after images are required." });
    }

    const beforeFile = req.files["before_image"][0];
    const afterFile = req.files["after_image"][0];

    // Build the frontend accessible URLs
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    // We assume backend runs on localhost:5000 if not specified
    const backendUrl = "http://localhost:5000"; 
    
    const beforeUrl = `${backendUrl}/uploads/${beforeFile.filename}`;
    const afterUrl = `${backendUrl}/uploads/${afterFile.filename}`;

    // Convert images for Groq Vision
    console.log("analyzeDamage: Processing images with Sharp...");
    const beforeBase64 = await getBase64Image(beforeFile.path);
    const afterBase64 = await getBase64Image(afterFile.path);
    console.log("analyzeDamage: Images processed, calling Groq...");

    const promptText = `
You are a car damage assessment AI. Compare these two car images (the first image is the "before rental trip" state and the second image is the "after rental trip" state).
Identify: 1) New scratches 2) New dents 3) Paint damage 4) Any other visible damage.
For each new damage found that wasn't there before, provide: location on car, severity (minor/moderate/severe), estimated repair cost in INR.
If there is no new damage, just output an empty damages array.
Return the result strictly as a valid JSON object matching this schema:
{
  "damages": [
    {
      "type": "scratch" | "dent" | "paint" | "other",
      "location": "string",
      "severity": "minor" | "moderate" | "severe",
      "estimated_cost_inr": 0
    }
  ],
  "total_estimated_cost": 0,
  "verdict": "no_damage" | "minor" | "significant"
}
Output NOTHING else but the JSON itself. Do not wrap in markdown tags like \`\`\`json.
`;

    // Make request to Groq SDK
    const response = await groq.chat.completions.create({
      model: "meta-llama/llama-4-scout-17b-16e-instruct",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: promptText },
            { type: "image_url", image_url: { url: beforeBase64 } },
            { type: "image_url", image_url: { url: afterBase64 } },
          ],
        },
      ],
      temperature: 0.1,
      max_tokens: 2048, // increased for more detail
    });

    let rawResponse = response.choices[0]?.message?.content?.trim();
    console.log("analyzeDamage: Groq response received", rawResponse);
    if (!rawResponse) {
      throw new Error("No response from Groq Vision API");
    }

    // Sometimes LLMs still wrap in markdown
    if (rawResponse.startsWith("```json")) {
      rawResponse = rawResponse.replace(/```json/g, "").replace(/```/g, "").trim();
    } else if (rawResponse.startsWith("```")) {
      rawResponse = rawResponse.replace(/```/g, "").trim();
    }

    let parsedResult;
    try {
      parsedResult = JSON.parse(rawResponse);
    } catch (parseError) {
      console.error("Failed to parse Groq response:", rawResponse);
      return res.status(500).json({ success: false, message: "AI returned invalid format." });
    }

    // Save to database
    const newReport = await DamageReport.create({
      booking_id,
      images: {
        before: beforeUrl,
        after: afterUrl,
      },
      damages: parsedResult.damages || [],
      total_estimated_cost: parsedResult.total_estimated_cost || 0,
      verdict: parsedResult.verdict || "no_damage",
    });

    return res.status(201).json({
      success: true,
      data: newReport,
    });
  } catch (error) {
    console.error("Error in analyzeDamage:", error);
    return res.status(500).json({ success: false, message: error.message || "Internal server error" });
  }
};
