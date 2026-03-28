
const express = require('express');
const cors = require('cors');
require('dotenv').config(); 
const { GoogleGenAI } = require('@google/genai');

const app = express();
const PORT = process.env.PORT || 3000;


const ai = new GoogleGenAI({}); 

// 2. Middleware
app.use(cors()); // Enable CORS for the frontend to connect
app.use(express.json()); // To parse JSON bodies from the frontend

// 3. API Endpoint
app.post('/generate-diagram', async (req, res) => {
    const { prompt } = req.body;

    if (!prompt) {
        return res.status(400).json({ error: 'Diagram prompt is required.' });
    }

    // Instruction to the model to only return SVG code
    console.log(req.body);
    const systemInstruction = `You are a professional diagram generator. Your task is to generate a single, valid, clean, and complete SVG code snippet that visually represents the user's request. DO NOT include any text before or after the SVG block. DO NOT include any markdown formatting like \`\`\`svg. The output MUST be only the raw <svg>...</svg> code. Ensure the SVG is well-sized, centered, and visible with proper stroke and fill.`;
    
    // The user's full request
    const userPrompt = `Generate a scalable vector graphics (SVG) diagram for the following: "${prompt}"`;

    try {
        // 4. Gemini API Call
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash', 
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            config: {
                systemInstruction: systemInstruction,
                temperature: 0.3 
            }
        });

        // The response text should be the raw SVG code
        let svgCode = response.text.trim();

        // 5. Basic cleanup (in case the model is slightly verbose)
        if (svgCode.startsWith('```')) {
            // Remove markdown if it was accidentally included
            svgCode = svgCode.replace(/```(svg)?\s*/, '').replace(/```$/, '');
        }

        // 6. Response to Client
        if (svgCode.startsWith('<svg')) {
            res.json({ success: true, svgCode: svgCode });
        } else {
            // Model returned something that wasn't SVG
            console.warn('Model did not return valid SVG. Raw output:', svgCode);
            res.status(500).json({ error: 'AI did not return a valid diagram code. Please try a more specific prompt.' });
        }

    } catch (error) {
        console.error('Error generating diagram:', error);
        res.status(500).json({ error: 'Internal server error while communicating with Gemini API.' });
    }
});

// 4. Server Start
app.listen(PORT, () => {
    console.log(`Diagram Generator Backend running at http://localhost:${PORT}`);
});