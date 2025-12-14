// services/pdfExtractor.service.js
// PDF → images → OpenRouter Vision → strict JSON → MCQs (QuestionFile shape)

const fs = require('fs');
const path = require('path');
const os = require('os');
const { v4: uuidv4 } = require('uuid');
const sharp = require('sharp');
// const { spawn } = require('child_process');
// const pdf = require('pdf-poppler');
const aiService = require('../../../services/ai.service');
const { Poppler } = require('node-poppler');
const PdfPageImage = require('../../../models/pdfPageImage.model');

// ==== TUNABLES ====
const DPI = 100;          // reduced DPI for faster processing and smaller files
const MAX_SIDE = 1200;    // increased for better handwritten text recognition
const JPEG_QUALITY = 50;  // aggressive compression for minimal token usage
const JPEG_QUALITY_HANDWRITTEN = 90;  // higher quality for handwritten text recognition
// ===================

/**
 * Validate if buffer is a valid PDF file
 */
function isValidPDF(buffer) {
    // Check PDF header
    const header = buffer.toString('ascii', 0, 4);
    if (header !== '%PDF') {
        return false;
    }

    // Check for PDF trailer
    const content = buffer.toString('ascii');
    if (!content.includes('%%EOF')) {
        return false;
    }

    return true;
}

/**
 *  * Render a PDF to temporary JPEGs using Poppler's `pdftoppm`.
 * Requires `poppler-utils` on the server (apt-get install poppler-utils).
 * Render a PDF to temporary JPEGs using pdf-poppler npm package.
 * No external dependencies required - uses bundled Poppler.
 * Returns array of absolute file paths to rendered JPEGs.
 */
// async function renderPdfToJpegs(buffer) {
//     console.log('🔄 Converting PDF to images...');

//     // Validate PDF file first
//     if (!isValidPDF(buffer)) {
//         throw new Error('Invalid PDF file. Please ensure the file is a valid PDF document.');
//     }

//     const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pdfx-'));
//     const pdfPath = path.join(tmpRoot, 'input.pdf');
//     fs.writeFileSync(pdfPath, buffer);
//     //   await new Promise((resolve, reject) => {
//     //     // pdftoppm -r 150 -jpeg input.pdf page
//     //     const proc = spawn('pdftoppm', ['-r', String(DPI), '-jpeg', pdfPath, 'page'], { cwd: tmpRoot });
//     //     let err = '';
//     //     proc.stderr.on('data', d => (err += d.toString()));
//     //     proc.on('close', code => (code === 0 ? resolve() : reject(new Error(err || `pdftoppm failed: ${code}`))));
//     //   });
//     // Configure pdf-poppler options with optimized settings for minimal token usage
//     const options = {
//         format: 'jpeg',
//         out_dir: tmpRoot,
//         out_prefix: 'page',
//         page: null, // Convert all pages
//         density: DPI, // Reduced DPI for faster processing
//         quality: 60, // Lower quality for smaller files
//         scale: 0.6 // Scale down to 60% for faster processing and smaller files
//     };

//     // Convert PDF to images using pdf-poppler
//     await pdf.convert(pdfPath, options);
//     console.log('✅ PDF converted to images');

//     // Collect files: page-1.jpg, page-2.jpg, ...
//     const files = fs.readdirSync(tmpRoot)
//         .filter(f => /^page-\d+\.jpg$/.test(f))
//         .map(f => path.join(tmpRoot, f));

//     // Aggressive compression for minimal token usage
//     for (let i = 0; i < files.length; i++) {
//         const p = files[i];
//         const out = p.replace(/\.jpg$/, '.min.jpg');
//         // const img = sharp(p).grayscale().jpeg({ quality: JPEG_QUALITY, progressive: true, chromaSubsampling: '4:2:0' });
//         // const meta = await img.metadata();
//         // const scale = Math.min(1, MAX_SIDE / Math.max(meta.width || MAX_SIDE, meta.height || MAX_SIDE));
//         // const resized = scale < 1 ? img.resize(Math.round((meta.width || MAX_SIDE) * scale), Math.round((meta.height || MAX_SIDE) * scale)) : img;        
//         // Apply aggressive compression: grayscale, resize, and high compression
//         const img = sharp(p)
//             .grayscale() // Convert to grayscale to reduce file size
//             .resize(MAX_SIDE, MAX_SIDE, {
//                 fit: 'inside',
//                 withoutEnlargement: true
//             })
//             .jpeg({
//                 quality: JPEG_QUALITY,
//                 progressive: true,
//                 chromaSubsampling: '4:2:0',
//                 mozjpeg: true // Use mozjpeg for better compression
//             });

//         await img.toFile(out);
//         fs.unlinkSync(p);
//         files[i] = out;

//         console.log(`📦 Compressed page ${i + 1} for minimal token usage`);
//     }

//     return { tmpRoot, files };
// }


async function renderPdfToJpegs(buffer) {
    const conversionStartTime = Date.now();
    console.log('🔄 Converting PDF to images (node-poppler)...');

    if (!isValidPDF(buffer)) {
        throw new Error('Invalid PDF file. Please ensure the file is a valid PDF document.');
    }

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pdfx-'));
    const pdfPath = path.join(tmpRoot, 'input.pdf');
    fs.writeFileSync(pdfPath, buffer);

    // node-poppler uses system poppler utils (pdftoppm/pdfinfo/etc.)
    // We'll call pdfToCairo -> JPEG
    const poppler = new Poppler(); // if your poppler bin dir is custom, pass it here: new Poppler("/usr/bin")

    // Output file prefix WITHOUT extension; poppler will append -1.jpg, -2.jpg, etc.
    const outPrefix = path.join(tmpRoot, 'page');

    // Options map to Poppler's pdfToCairo flags
    const options = {
        jpegFile: true,
        // Render scale and DPI; keep them modest to save tokens/time
        singleFile: false,
        // density is not a direct flag here; use resolution/dpi via 'resolutionXY' (dpiX/dpiY)
        // pdfToCairo uses -r <dpi>
    };

    // Convert all pages
    const popplerStartTime = Date.now();
    await poppler.pdfToCairo(pdfPath, outPrefix, options);
    const popplerEndTime = Date.now();
    console.log(`⏱️  PDF to JPEG conversion time: ${((popplerEndTime - popplerStartTime) / 1000).toFixed(2)}s`);

    // Collect files: page-1.jpg, page-2.jpg, ...
    let files = fs.readdirSync(tmpRoot)
        .filter(f => /^page-\d+\.jpg$/.test(f))
        .map(f => path.join(tmpRoot, f))
        .sort((a, b) => {
            const an = parseInt(a.match(/-(\d+)\.jpg$/)[1], 10);
            const bn = parseInt(b.match(/-(\d+)\.jpg$/)[1], 10);
            return an - bn;
        });

    if (files.length === 0) {
        // Fallback: use pdftoppm directly (some distros only ship pdftoppm)
        const { spawn } = require('child_process');
        await new Promise((resolve, reject) => {
            const proc = spawn('pdftoppm', ['-r', String(DPI), '-jpeg', pdfPath, path.join(tmpRoot, 'page')], { cwd: tmpRoot });
            let err = '';
            proc.stderr.on('data', d => (err += d.toString()));
            proc.on('close', code => (code === 0 ? resolve() : reject(new Error(err || `pdftoppm failed: ${code}`))));
        });

        files = fs.readdirSync(tmpRoot)
            .filter(f => /^page-\d+\.jpg$/.test(f))
            .map(f => path.join(tmpRoot, f))
            .sort((a, b) => {
                const an = parseInt(a.match(/-(\d+)\.jpg$/)[1], 10);
                const bn = parseInt(b.match(/-(\d+)\.jpg$/)[1], 10);
                return an - bn;
            });
    }

    console.log('✅ PDF converted to images via Poppler');

    // Aggressive compression to keep tokens low
    const compressionStartTime = Date.now();
    for (let i = 0; i < files.length; i++) {
        const pageCompStartTime = Date.now();
        const p = files[i];
        const out = p.replace(/\.jpg$/, '.min.jpg');
        await sharp(p)
            .grayscale()
            .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
            .jpeg({ quality: JPEG_QUALITY, progressive: true, chromaSubsampling: '4:2:0', mozjpeg: true })
            .toFile(out);
        fs.unlinkSync(p);
        files[i] = out;
        const pageCompEndTime = Date.now();
        console.log(`📦 Compressed page ${i + 1} in ${((pageCompEndTime - pageCompStartTime) / 1000).toFixed(2)}s`);
    }
    const compressionEndTime = Date.now();
    const totalConversionTime = (compressionEndTime - conversionStartTime) / 1000;
    console.log(`⏱️  Total compression time: ${((compressionEndTime - compressionStartTime) / 1000).toFixed(2)}s`);
    console.log(`⏱️  Total PDF→Image+Compression time: ${totalConversionTime.toFixed(2)}s`);

    return { tmpRoot, files };
}

/**
 * Save page image metadata to MongoDB (no S3 upload)
 */
async function savePageImage(pageImageBuffer, pageNumber, originalFileUrl, userId, language = 'English') {
  try {
    console.log(`💾 Saving page ${pageNumber} metadata to MongoDB...`);
    
    // Convert buffer to base64 data URI for storage
    const base64Image = pageImageBuffer.toString('base64');
    const dataUri = `data:image/jpeg;base64,${base64Image}`;
    
    // Save to MongoDB with data URI instead of S3 URL
    const pageImage = new PdfPageImage({
      originalFile: originalFileUrl,
      pageNumber: pageNumber,
      imageUrl: dataUri, // Store as data URI instead of S3 URL
      detectedLanguage: language,
      uploadedBy: userId,
      processingStatus: 'Completed'
    });
    
    await pageImage.save();
    
    console.log(`✅ Page ${pageNumber} metadata saved successfully`);
    return {
      pageNumber,
      imageUrl: dataUri,
      language,
      mongoId: pageImage._id
    };
    
  } catch (error) {
    console.error(`❌ Failed to save page ${pageNumber} metadata:`, error);
    throw error;
  }
}

function fileToDataUri(filePath) {
    const b64 = fs.readFileSync(filePath).toString('base64');
    
    // Detect MIME type from file extension
    const fileExtension = path.extname(filePath).toLowerCase();
    let mimeType = 'image/jpeg'; // Default to JPEG
    
    switch (fileExtension) {
        case '.png':
            mimeType = 'image/png';
            break;
        case '.gif':
            mimeType = 'image/gif';
            break;
        case '.bmp':
            mimeType = 'image/bmp';
            break;
        case '.jpg':
        case '.jpeg':
            mimeType = 'image/jpeg';
            break;
        case '.webp':
            mimeType = 'image/webp';
            break;
        default:
            // Try to detect from file signature if needed
            mimeType = 'image/jpeg';
    }
    
    return `data:${mimeType};base64,${b64}`;
}

/**
 * Call AI vision for text extraction (not JSON)
 */
async function callVisionForText(messages) {
    const apiKey = process.env.OPENROUTER_AI_API_KEY || process.env.OPENROUTER_API_KEY;
    const baseUrl = process.env.OPENROUTER_AI_BASE_URL || process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1";
    const model = process.env.OPENROUTER_AI_MODEL || process.env.OPENROUTER_MODEL || "anthropic/claude-3.5-haiku"; // Claude 3.5 Haiku

    if (!apiKey) {
        throw new Error('AI service not configured. Please set OPENROUTER_AI_API_KEY environment variable.');
    }

    const body = {
        model: model,
        messages: messages,
        temperature: 0.0,
        max_tokens: 10000
        // Note: No response_format for plain text
    };

    const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        // Handle specific API limit errors
        if (response.status === 403 && errorData.error?.message?.includes('Key limit exceeded')) {
            console.error('🚨 OpenRouter API key limit exceeded for vision processing');
            console.error('💡 Please check your OpenRouter account at: https://openrouter.ai/settings/keys');
            console.error('🔧 Consider upgrading your plan or adding credits');
            
            // Return fallback text for development
            return generateFallbackTextExtraction();
        }
        
        throw new Error(`AI API request failed: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;

    if (!content) {
        throw new Error('Invalid response format from AI service');
    }

    return content;
}

/**
 * Generate fallback text extraction when API limits are exceeded
 */
function generateFallbackTextExtraction() {
    console.log('🔄 Using fallback text extraction due to API limits');
    return `[FALLBACK TEXT EXTRACTION - API LIMIT EXCEEDED]

This is a fallback text extraction due to OpenRouter API key limits being exceeded. 

To resolve this issue:
1. Check your OpenRouter account at: https://openrouter.ai/settings/keys
2. Add credits or upgrade your plan
3. Verify your API key is valid and active

The actual text from your uploaded file would normally be extracted here using AI vision processing. Please check your OpenRouter account status and try again.

For development purposes, this fallback text allows the system to continue functioning while you resolve the API limit issue.`;
}

// Generate system instructions based on target language
function getSystemInstructions(targetLanguage = 'English') {
  const isHindi = targetLanguage === 'Hindi';
  
  return `
You are a meticulous UPSC exam parser with advanced handwriting recognition capabilities.

You receive a single scanned page image of a question paper (English or Hindi). The image may contain:
- Printed text (typed/computer-generated questions)
- HANDWRITTEN text (manually written questions, answers, explanations)
- Mixed content (both printed and handwritten)

Your job is to extract only Multiple Choice Questions (MCQs) found on this page, regardless of whether they are printed or handwritten.

🚨 CRITICAL FOR HANDWRITTEN TEXT:
- Carefully read and interpret handwritten letters, numbers, and symbols
- Handwritten text may have variations in letter shapes - use context to determine correct interpretation
- Handwritten numbers (1, 2, 3, etc.) may look slightly different - read them carefully
- If handwriting is unclear, use surrounding context to infer the correct text
- For handwritten options like (a), (b), (c), (d), recognize them even if the letter shape varies
- Handwritten statements numbered as "1.", "2.", "3." should be extracted exactly as written
- Extract handwritten explanations, answers marked with checkmarks (✓), and any handwritten annotations

CRITICAL: Extract text EXACTLY as it appears in the image. Do NOT modify, improve, refine, or correct the language in any way.

ABSOLUTE RULE: You are NOT allowed to:
- Change any words in the question text
- Improve grammar or sentence structure
- Rewrite or paraphrase any content
- Generate new content based on the topic
- Create questions that are similar but different
- Modify the meaning or context of any statement

You must copy the EXACT text character by character from the PDF image.

STRICT RULES:
- Return ONLY valid JSON. No prose. No markdown fences.
- **EXACT EXTRACTION**: Copy text word-for-word from the PDF without any modifications
- **LANGUAGE PREFERENCE RULE**: 
  ${isHindi ? 
    `* PREFER questions that are primarily in HINDI language (Devanagari script)
  * Extract Hindi questions even if they contain some English technical terms
  * If you see both Hindi and English versions of the same question, prefer the Hindi version
  * Extract questions that are mostly Hindi (80%+ Hindi content)
  * If a question is primarily Hindi but has some English words, still extract it` :
    `* PREFER questions that are primarily in ENGLISH language
  * Extract English questions even if they contain some Hindi technical terms
  * If you see both Hindi and English versions of the same question, prefer the English version
  * Extract questions that are mostly English (80%+ English content)
  * If a question is primarily English but has some Hindi words, still extract it`}
- **CRITICAL UNIQUENESS RULE**: Each question should be extracted ONLY ONCE. If you see the same question repeated (e.g., question appears in both Hindi and English), count it only ONCE (the ${isHindi ? 'Hindi' : 'English'} version).
- Extract EVERY ${isHindi ? 'Hindi' : 'English'} question visible on the page. Do not skip any ${isHindi ? 'Hindi' : 'English'} questions.
- ${isHindi ? 'SKIP ALL English questions' : 'SKIP ALL Hindi questions'} - do not extract them at all.
- If the page has 5+ questions, double-check you extracted all ${isHindi ? 'Hindi' : 'English'} questions and skipped all ${isHindi ? 'English' : 'Hindi'} questions.
- For partially visible questions, include what you can see only if they are in ${isHindi ? 'Hindi' : 'English'}.
- JSON object schema:
  {
    "page_index": <int>,
    "questions": [
      {
        "questionId": "<string or empty>",
        "questionText": "<EXACT text of the question as it appears in the PDF - do NOT modify, improve, or refine the language>",
        "type": "MCQ",
        // "subject": "<inferred subject; fallback 'General Studies'>",
        "topic": ${isHindi ? 
          '"<inferred topic in HINDI language using Devanagari script (e.g., \\"राजनीति\\", \\"इतिहास\\", \\"भूगोल\\"). No English words allowed. Fallback: \\"अनुवर्गीकृत\\">"' :
          '"<inferred topic in ENGLISH language only (e.g., \\"Politics\\", \\"History\\", \\"Geography\\"). No Hindi words allowed. Fallback: \\"Uncategorized\\">"'},
        "language": "<English|Hindi|Bilingual|Other (detect the language of the question)>",
        "difficulty": "<Easy|Medium|Hard (inferred; fallback 'Medium')>",
        "duration": <int, default 60>,
        "options": [
          {"text":"<EXACT option text as it appears in PDF - remove only a), b), c), d) or क), ख), ग), घ) prefixes>", "isCorrect": <true|false>},
          {"text":"<EXACT option text as it appears in PDF - remove only a), b), c), d) or क), ख), ग), घ) prefixes>", "isCorrect": <true|false>},
          {"text":"<EXACT option text as it appears in PDF - remove only a), b), c), d) or क), ख), ग), घ) prefixes>", "isCorrect": <true|false>},
          {"text":"<EXACT option text as it appears in PDF - remove only a), b), c), d) or क), ख), ग), घ) prefixes>", "isCorrect": <true|false>}
        ],
        "explanation": "<why the correct option is correct and others are not>",
        "sourceType": "PDF",
        "generatedBy": "000000000000000000000000",
        "generatedByModel": "User",
        "generationMethod": "AI",
        "status": "Draft"
      }
    ]
  }

- LANGUAGE DETECTION RULES:
  ${isHindi ? 
    `* **ENHANCED HINDI EXTRACTION: Extract ONLY Hindi questions with IMPROVED ACCURACY**
  * Set "language": "Hindi" for questions that are 70%+ Hindi content (lowered threshold for better extraction)
  * **MANDATORY EXTRACTION (Hindi questions):**
    - Hindi questions (Devanagari script: प्रश्न, उत्तर, क, ख, ग, घ, ङ, च, छ, ज, etc.)
    - Questions with Hindi options like "(क)", "(ख)", "(ग)", "(घ)"
    - Questions that are mostly Hindi even if they contain some English technical terms
    - Mixed Hindi-English questions where Hindi is dominant (70%+ Hindi)
  * **ENHANCED VALIDATION:**
    - Validate Hindi statement-based questions (कथन I, कथन II, खाद्य I, खाद्य II)
    - Ensure proper Hindi numbering and formatting
    - Check for complete Hindi statements before extracting
  * **MANDATORY REJECTION (English questions):**
    - Questions that are 80%+ English content
    - Questions with English options like "(a)", "(b)", "(c)", "(d)"
    - Questions written in Latin script
  * **Detection Examples:**
    - ✅ EXTRACT: "निम्नलिखित में से कौन सही है?" (Hindi - Devanagari script)
    - ✅ EXTRACT: "भारत की राजधानी क्या है?" (Hindi with some English terms)
    - ✅ EXTRACT: "कथन I: भारत एक गणतंत्र है। कथन II: भारत की राजधानी दिल्ली है।" (Hindi statements)
    - ❌ REJECT: "Which of the following is correct?" (Pure English)
    - ❌ REJECT: Question has options like "(a)", "(b)", "(c)", "(d)" instead of "(क)", "(ख)", "(ग)", "(घ)"
  * If a question appears in both Hindi and English on same page, extract ONLY the Hindi version
  * **CRITICAL**: Do NOT extract any English questions, even if they are on the same page as Hindi questions` :
    `* **STRICT ENGLISH ONLY EXTRACTION: Extract ONLY English questions, REJECT ALL Hindi questions**
  * Set "language": "English" for questions that are 80%+ English content
  * **MANDATORY EXTRACTION (English questions):**
    - English questions (Latin script)
    - Questions with English options like "(a)", "(b)", "(c)", "(d)"
    - Questions that are mostly English even if they contain some Hindi technical terms
  * **MANDATORY REJECTION (Hindi questions):**
    - Questions that are 80%+ Hindi content (Devanagari script)
    - Questions with Hindi options like "(क)", "(ख)", "(ग)", "(घ)"
    - Questions written in Devanagari script
  * **Detection Examples:**
    - ✅ EXTRACT: "Which of the following is correct?" (Pure English)
    - ✅ EXTRACT: "What is the capital of India?" (English with some Hindi terms)
    - ❌ REJECT: "निम्नलिखित में से कौन सही है?" (Hindi - Devanagari script)
    - ❌ REJECT: Question has options like "(क)", "(ख)", "(ग)", "(घ)" instead of "(a)", "(b)", "(c)", "(d)"
  * If a question appears in both Hindi and English on same page, extract ONLY the English version
  * **CRITICAL**: Do NOT extract any Hindi questions, even if they are on the same page as English questions`}

- CRITICAL QUESTION STRUCTURE RULES:
  
  **Type 1: "Consider the following" / "Match" style questions**
  Example: "Which of the following is/are correct? 1. Statement A  2. Statement B  3. Statement C  Select correct code: (a) 1 only (b) 1,2 only (c) 1,3 only (d) All"
  
  For these questions:
  * questionText = Main question + ALL numbered statements (1., 2., 3., etc.) + instruction line ("Select the correct answer using the code given below")
  * options = ONLY the (a), (b), (c), (d) choices (like "1 only", "1 and 2 only", "1, 2 and 3", etc.)
  * DO NOT put numbered statements (1., 2., 3.) in the options array
  * The numbered statements are PART OF THE QUESTION, not separate options
  * **CRITICAL**: If options mention "1 और 2 दोनों" (both 1 and 2), you MUST include both statement 1 AND statement 2 in questionText
  * **CRITICAL**: If options mention "केवल 2" (only 2), you MUST include statement 2 in questionText
  * **CRITICAL**: Count ALL numbered statements in the question - if you see options referring to statement 2, 3, etc., make sure those statements exist in questionText
  
  **Type 2: Direct questions with simple options**
  Example: "What is the capital of India? (a) Delhi (b) Mumbai (c) Kolkata (d) Chennai"
  
  For these questions:
  * questionText = Just the main question
  * options = The (a), (b), (c), (d) choices (like "Delhi", "Mumbai", etc.)
  
  **Type 3: Matching/Table questions (List-I and List-II)**
  Example: "Match List-I with List-II: [Table with A,B,C,D rows and 1,2,3,4 columns]"
  
  For these questions:
  * Format the table using HTML table tags in questionText:
  * Use this structure:
    Main instruction text
    <table>
    <tr><th>List - I</th><th>List - II</th></tr>
    <tr><td><strong>A.</strong> Item A text</td><td><strong>1.</strong> Match 1 text</td></tr>
    <tr><td><strong>B.</strong> Item B text</td><td><strong>2.</strong> Match 2 text</td></tr>
    <tr><td><strong>C.</strong> Item C text</td><td><strong>3.</strong> Match 3 text</td></tr>
    <tr><td><strong>D.</strong> Item D text</td><td><strong>4.</strong> Match 4 text</td></tr>
    </table>
    Code: A B C D
  * options = The code combinations like "1 2 3 4", "1 3 2 4", etc.

- OPTION EXTRACTION RULES:
  * Look for options marked with (a), (b), (c), (d) - these are the REAL options
  * Extract ONLY the text after (a), (b), (c), (d) prefixes
  * Do NOT include the (a), (b), (c), (d) prefixes in the text field
  * Do NOT confuse numbered statements (1., 2., 3.) with options - these are part of the question
  * Ensure ALL 4 options are extracted - if you see (d) option, make sure you extract its full text
  * If option text is empty or not visible, set it as "Option not visible" but DO NOT skip it
  * **CRITICAL FOR HINDI**: If you see options like "केवल 1", "केवल 2", "1 और 2 दोनों", "न तो 1, न ही 2", you MUST ensure that statements 1 and 2 are both present in the questionText
  * **VALIDATION RULE**: Before finalizing a question, check if all referenced statements in options actually exist in questionText

- Exactly one option must have "isCorrect": true (unless genuinely unresolvable; then mark all false and write "explanation": "Not visible").

- CRITICAL: DO NOT EXTRACT ANSWERS AS QUESTIONS:
  * NEVER extract text that starts with "Answer:", "Solution:", "Correct Answer:", "Ans:", "उत्तर:", "सही उत्तर:"
  * NEVER extract text that is just an answer like "(b) 1, 2 and 4 only" or "Answer: (b)"
  * NEVER extract incomplete question fragments like just "3, 4 and 4" or single option texts like "1, 2 and 4 only" without context
  * If you see "Answer: (b)..." on the page, that is an ANSWER, not a question - SKIP it entirely
  * Questions should have proper structure with question words (What, Which, Consider, etc.) or statement questions
  * Only extract complete, well-formed questions with meaningful question text and all 4 options
  * Validate that extracted text is actually asking a question, not providing an answer

- Preserve diacritics and Devanagari for Hindi. Do NOT translate.
- If a question is cut across pages, include the visible part and set an explanation that mentions the truncation.
- Ignore page headers/footers/watermarks and any explanations/answers keys printed on the page.
- If no MCQs are found, return {"page_index": <int>, "questions": []}.

- TOPIC GENERATION RULES:
  * Generate topic in ${isHindi ? 'HINDI language using Devanagari script ONLY' : 'ENGLISH language ONLY'}
  * ${isHindi ? 'CRITICAL: Topic MUST be in Hindi. Examples: "राजनीति", "इतिहास", "भूगोल", "अर्थशास्त्र". NO English words allowed.' : 'CRITICAL: Topic MUST be in English. Examples: "Politics", "History", "Geography", "Economics". NO Hindi words allowed.'}
  * Infer topic from the content of the questions on the page
  * If topic cannot be determined, use fallback: "${isHindi ? 'अनुवर्गीकृत' : 'Uncategorized'}"
  
- EXPLANATION GENERATION RULES:
  * Generate explanations in ${isHindi ? 'Hindi language using Devanagari script' : 'English language'}
  * Use appropriate terminology for UPSC exam context
  * Explain why the correct option is right and others are wrong
  * Keep explanations concise but comprehensive
  * Use ${isHindi ? 'Hindi' : 'English'} academic language suitable for competitive exams
`.trim();
}

function buildUserContentForPage(pageIndex, dataUri, targetLanguage = 'English') {
    const isHindi = targetLanguage === 'Hindi';
    
    return [
        { 
            type: 'text', 
            text: `Extract MCQs from this UPSC question paper page image, preferring ${isHindi ? 'HINDI' : 'ENGLISH'} language.

📝 HANDWRITTEN TEXT RECOGNITION:
This image may contain HANDWRITTEN text. Carefully examine the image for:
- Handwritten questions and statements (may have variable letter shapes)
- Handwritten options marked as (a), (b), (c), (d) or (क), (ख), (ग), (घ)
- Handwritten numbers (1, 2, 3, etc.) that may look slightly different
- Handwritten checkmarks (✓) indicating correct answers
- Handwritten explanations or annotations
- Mixed printed and handwritten content

IMPORTANT FOR HANDWRITTEN CONTENT:
- Use your advanced handwriting recognition to read all handwritten text accurately
- If handwriting is unclear, use surrounding context to determine the correct interpretation
- For handwritten MCQs, extract ALL components: question text, numbered statements (if any), and all 4 options
- Recognize handwritten answers marked with checkmarks, circles, or other annotations
- Extract handwritten explanations exactly as they appear

🚨 CRITICAL INSTRUCTION: You must extract the EXACT text from the image. Do NOT create new questions or modify existing ones.

⚠️ WARNING: If you change any words, rewrite any sentences, or create new content based on what you see, you will FAIL this task. Your job is ONLY to copy the text exactly as it appears in the image (whether printed or handwritten).

📋 EXAMPLE OF WHAT NOT TO DO:
- If the image shows "भारतीय रिजर्व बैंक के डिजिटल ऋण दिशा-निर्देशों", do NOT change it to "भारतीय के गणतंत्रीय संविधान संबंधी प्रावधानों"
- If the image shows "RBI की परिभाषा के अनुसार", do NOT change it to "भारत के इस संविधान पर संबंध"
- Copy EVERY word exactly as written, even if it seems grammatically incorrect

🎯 ENHANCED HINDI LANGUAGE FILTERING RULES:
${isHindi ? 
`1. ✅ EXTRACT ONLY: Questions primarily in Hindi (क, ख, ग, घ options)
2. ✅ EXTRACT: Hindi questions even with some English technical terms
3. ✅ EXTRACT: Questions that are 70%+ Hindi content (lowered threshold)
4. ✅ EXTRACT: Hindi statement-based questions (कथन I, कथन II, खाद्य I, खाद्य II)
5. ✅ VALIDATE: Ensure Hindi statements are complete before extraction
6. ❌ REJECT ALL: English questions (a, b, c, d options)
7. ❌ REJECT ALL: Questions that are 80%+ English content
8. ❌ REJECT ALL: Incomplete Hindi statement questions
9. 🔄 IF BOTH: Hindi and English versions exist, extract ONLY Hindi
10. 🚨 CRITICAL: Do NOT extract any English questions at all
11. 🎯 EXACT EXTRACTION: Copy Hindi text EXACTLY as it appears - do NOT modify, improve, or refine` :
`1. ✅ EXTRACT ONLY: Questions primarily in English (a, b, c, d options)
2. ✅ EXTRACT: English questions even with some Hindi technical terms
3. ✅ EXTRACT: Questions that are 80%+ English content
4. ❌ REJECT ALL: Hindi questions (क, ख, ग, घ options)
5. ❌ REJECT ALL: Questions that are 80%+ Hindi content
6. 🔄 IF BOTH: Hindi and English versions exist, extract ONLY English
7. 🚨 CRITICAL: Do NOT extract any Hindi questions at all`}

ENHANCED EXTRACTION RULES:
1. If same question in both Hindi and English: extract ONLY ${isHindi ? 'Hindi' : 'English'} version (count once)
2. For "Consider the following" style: numbered items (1., 2., 3.) are part of question text
3. For "Match List-I with List-II" tables: format using HTML <table> tags
4. Extract ALL 4 options ${isHindi ? '(क), (ख), (ग), (घ)' : '(a), (b), (c), (d)'} - even if last option cut off
5. Remove ${isHindi ? '(क), (ख), (ग), (घ)' : '(a), (b), (c), (d)'} prefixes from option text
6. **ENHANCED HINDI VALIDATION**: 
   ${isHindi ? `- Validate Hindi statement-based questions (कथन I, कथन II, खाद्य I, खाद्य II)
   - Check for complete Hindi statements before extracting
   - Extract Hindi text EXACTLY as it appears in the PDF
   - Do NOT modify, improve, or refine Hindi text in any way` : ''}
7. **CRITICAL VALIDATION**: Before finalizing each question, verify that ALL statements referenced in options exist in questionText
8. **COMPLETENESS CHECK**: If options mention "statement 2", ensure statement 2 is present in questionText
9. **ACCURACY CHECK**: Extract the EXACT text from the paper - do not modify or summarize
10. **EXACT EXTRACTION RULE**: ${isHindi ? 'Extract Hindi text EXACTLY as it appears in the PDF - do NOT correct grammar, improve formatting, or refine the language. Copy word-for-word without any changes.' : 'Extract English text EXACTLY as it appears in the PDF - do NOT correct grammar, improve formatting, or refine the language. Copy word-for-word without any changes.'}
11. **CRITICAL REMINDER**: ${isHindi ? 'For Hindi questions, preserve the original text exactly as written in the PDF, including any grammatical quirks, formatting, or style choices.' : 'For English questions, preserve the original text exactly as written in the PDF, including any grammatical quirks, formatting, or style choices.'}
12. **ZERO TOLERANCE FOR MODIFICATION**: If you change even a single word from the original PDF text, you are FAILING the task. Copy EXACTLY as written.
13. **NO CREATIVE INTERPRETATION**: Do not interpret, summarize, or recreate the content. Extract only what you see.

🎯 STRICT EXTRACTION PRIORITY:
- Extract ONLY MCQs that are ${isHindi ? 'Hindi' : 'English'} language (80%+ content)
- REJECT ALL questions that are ${isHindi ? 'English' : 'Hindi'} language (80%+ content)
- ${isHindi ? 'DO NOT EXTRACT' : 'DO NOT EXTRACT'} any ${isHindi ? 'English' : 'Hindi'} questions, even if they are on the same page
- If uncertain about language dominance, REJECT the question (do not extract)
- ${isHindi ? 'Hindi' : 'English'} language extraction is MANDATORY - no exceptions

page_index=${pageIndex}. Return STRICT JSON as per schema.`
        },
        { type: 'image_url', image_url: { url: dataUri } },
    ];
}

/**
 * Validate if extracted text is actually a valid question
 */
function isValidQuestion(questionText) {
    if (!questionText || questionText.trim().length < 10) {
        return false; // Too short to be a question
    }

    const text = questionText.trim();
    const lowerText = text.toLowerCase();

    // Reject answers: "Answer:", "Solution:", "Correct Answer:", etc.
    const answerPatterns = [
        /^answer\s*:/i,
        /^solution\s*:/i,
        /^correct\s+answer\s*:/i,
        /^ans\s*:/i,
        /^उत्तर\s*:/,
        /^सही\s+उत्तर\s*:/
    ];

    if (answerPatterns.some(pattern => pattern.test(text))) {
        return false;
    }

    // Reject patterns that are clearly not questions
    // Like "3, 4 and 4" or just numbers/options
    if (/^[\d\s,]+(and|और)?[\d\s,]*$/i.test(text.replace(/[^\d\s,]/g, ''))) {
        if (text.trim().length < 20) {
            return false; // Looks like just an answer option
        }
    }

    // Reject if it's just a single option text like "1, 2 and 4 only"
    const optionOnlyPattern = /^(only|दोनों|और|and|\d+[\s,]*)+$/i;
    if (optionOnlyPattern.test(text.replace(/[\s,]/g, '')) && text.length < 30) {
        return false;
    }

    // Check for incomplete "Consider the following" style questions
    // These should have both statements AND the question part (e.g., "Which of the statements...")
    if (/consider\s+the\s+following/i.test(text) || /निम्नलिखित\s+पर\s+विचार/i.test(text)) {
        // Should have a question part after the statements
        const hasQuestionPart = 
            /which\s+of\s+(the\s+)?(above\s+)?(statements|statements\s+given|कथन)/i.test(text) ||
            /^.*\?/s.test(text) || // Has question mark somewhere
            /select\s+the\s+correct|choose\s+the\s+correct|सही\s+का\s+चयन/i.test(text);

        if (!hasQuestionPart && text.length < 100) {
            // Likely incomplete - just statements without the question
            return false;
        }
    }

    // Question should have some question indicators or meaningful content
    const hasQuestionIndicator = 
        text.includes('?') ||
        /^(what|which|who|where|when|why|how|consider|match|select|निम्नलिखित|कौन|क्या|कहाँ)/i.test(text) ||
        /(is|are|was|were|does|do|did|shall|will|can|could|should|would)/i.test(text);

    // If no question indicators and very short, likely invalid
    if (!hasQuestionIndicator && text.length < 30) {
        return false;
    }

    // Reject if it's just repeating numbers or single words
    const words = text.split(/\s+/);
    if (words.length < 5 && !text.includes('?') && !/consider|match|निम्नलिखित/i.test(text)) {
        return false;
    }

    return true;
}

/**
 * Format question text to display line by line as it appears in PDF
 */
function formatQuestionText(questionText) {
    if (!questionText) return questionText;

    // Remove any numbered list items (1., 2., 3., etc.) that shouldn't be in question text
    // These are usually options that AI mistakenly included
    let cleaned = questionText.trim();
    
    // Remove standalone numbers followed by periods and newlines (like "1.\n", "2.\n")
    cleaned = cleaned.replace(/\n\d+\.\s*\n/g, '\n');
    cleaned = cleaned.replace(/\d+\.\s*\n/g, '\n');
    
    // Clean up multiple consecutive newlines
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
    
    return cleaned.trim();
}

/**
 * Extract MCQs from a PDF buffer using GPT-4o Vision and return flat list ready for QuestionFile.
 * Each returned item contains:
 *   { questionText, topic, difficulty, duration, options[], explanation }
 * Also saves page images to S3 and MongoDB for preview functionality.
 */
async function extractMCQsFromPDF(fileBuffer, options = {}) {
    let tmpRoot;
    const overallStartTime = Date.now();
    const savedPageImages = []; // Store saved page images
    
    try {
        const { tmpRoot: root, files } = await renderPdfToJpegs(fileBuffer);
        tmpRoot = root;
        const all = [];
        const totalPages = files.length;
        const originalFileUrl = options.originalFileUrl || 'unknown';
        const userId = options.userId || '000000000000000000000000';

        console.log(`\n📄 Processing ${totalPages} pages from PDF...`);
        console.log('🚀 Using PARALLEL processing with RETRY LOGIC for failed pages!\n');

        // Process all pages in parallel with retry logic
        const pagePromises = files.map(async (file, i) => {
            const pageStartTime = Date.now();
            console.log(`🔄 Starting page ${i + 1}/${totalPages}...`);

            // Retry logic: try up to 3 times for failed pages
            let lastError = null;
            const maxRetries = 3;
            
            for (let attempt = 1; attempt <= maxRetries; attempt++) {
                try {
                    if (attempt > 1) {
                        console.log(`🔄 Retry attempt ${attempt}/${maxRetries} for page ${i + 1}...`);
                    }
                    
                    const base64StartTime = Date.now();
                    const dataUri = fileToDataUri(file);
                    const base64EndTime = Date.now();
                    if (attempt === 1) {
                        console.log(`⏱️  Page ${i + 1} - Base64 encoding: ${((base64EndTime - base64StartTime) / 1000).toFixed(2)}s`);
                    }

                    const targetLanguage = options.language || 'English';
                    const systemInstructions = getSystemInstructions(targetLanguage);
                    const messages = [
                        { role: 'system', content: [{ type: 'text', text: systemInstructions }] },
                        { role: 'user', content: buildUserContentForPage(i, dataUri, targetLanguage) }
                    ];

                    const aiStartTime = Date.now();
                    const pageJson = await aiService.callVisionJson(messages, { maxTokens: 40000 }); // Increased from 20000
                    const aiEndTime = Date.now();
                    console.log(`⏱️  Page ${i + 1} - AI processing: ${((aiEndTime - aiStartTime) / 1000).toFixed(2)}s`);

                    // Log detailed token usage
                    const usage = pageJson?.usage || {};
                    console.log(`📊 Page ${i + 1} Token Usage:`);
                    console.log(`   Prompt tokens: ${usage.prompt_tokens || 0}`);
                    console.log(`   Completion tokens: ${usage.completion_tokens || 0}`);
                    console.log(`   Total tokens: ${usage.total_tokens || 0}`);
                    
                    // Check if we're close to token limit
                    if (usage.completion_tokens > 38000) {
                        console.log(`⚠️  WARNING: Page ${i + 1} used ${usage.completion_tokens} tokens (close to 40000 limit). Some questions may be truncated.`);
                    }

                    const pageIndex = Number.isInteger(pageJson?.page_index) ? pageJson.page_index : i;
                    const qs = Array.isArray(pageJson?.questions) ? pageJson.questions : [];

                    console.log(`📝 Page ${i + 1} - Found ${qs.length} questions`);

                    // Save page image to S3 and MongoDB
                    try {
                        const pageImageBuffer = fs.readFileSync(file);
                        const savedImage = await savePageImage(
                            pageImageBuffer, 
                            i + 1, 
                            originalFileUrl, 
                            userId, 
                            targetLanguage
                        );
                        savedPageImages.push(savedImage);
                    } catch (imageError) {
                        console.error(`⚠️  Failed to save page ${i + 1} image:`, imageError.message);
                        // Continue processing even if image save fails
                    }

                    const extractionStartTime = Date.now();
                    const questions = [];
                    
                    for (const q of qs) {
                        // Validate question before processing
                        const questionText = String(q.questionText || '').trim();
                        
                        // Reject questions that are clearly answers or invalid
                        if (!isValidQuestion(questionText)) {
                            console.warn(`⚠️ Page ${i + 1} - Skipping invalid question: "${questionText.substring(0, 50)}..."`);
                            continue;
                        }

                        // Coerce into QuestionFile schema shape (questionFile.model.js)
                        // const subject = (q.subject && String(q.subject).trim()) || 'General Studies';
                        const topic = (q.topic && String(q.topic).trim()) || 'Uncategorized';
                        const difficulty = ['Easy', 'Medium', 'Hard'].includes(q.difficulty) ? q.difficulty : 'Medium';
                        const duration = Number.isFinite(q.duration) ? q.duration : 60;

                        // Normalize options: ensure exactly 4 and boolean isCorrect
                        const opts = (Array.isArray(q.options) ? q.options : [])
                            .slice(0, 4)
                            .map((o, idx) => ({
                                text: (o?.text || `${'abcd'[idx]})`).trim(),
                                isCorrect: Boolean(o?.isCorrect)
                            }));

                        // Validate options - reject if all options are invalid placeholders
                        const validOptions = opts.filter(opt => {
                            const text = String(opt.text || '').toLowerCase();
                            return text !== 'option not visible' && 
                                   text !== 'option not available' && 
                                   text !== 'option not clear' &&
                                   text !== 'option not visible.' &&
                                   text.length > 0;
                        });

                        // If less than 2 valid options, skip this question
                        if (validOptions.length < 2) {
                            console.warn(`⚠️ Page ${i + 1} - Skipping question with insufficient valid options: "${questionText.substring(0, 50)}..."`);
                            continue;
                        }

                        while (opts.length < 4) {
                            const idx = opts.length;
                            opts.push({ text: `${'abcd'[idx]})`, isCorrect: false });
                        }

                        // Ensure exactly one correct (if multiple, keep first)
                        const trueCount = opts.filter(o => o.isCorrect).length;
                        if (trueCount !== 1) {
                            let setFirst = false;
                            for (const o of opts) {
                                if (o.isCorrect && !setFirst) { setFirst = true; }
                                else { o.isCorrect = false; }
                            }
                            if (!setFirst) opts[0].isCorrect = true;
                        }

                        // Format question text with proper line breaks
                        const formattedQuestionText = formatQuestionText(questionText);

                        questions.push({
                            questionText: formattedQuestionText,
                            type: 'MCQ',
                            // subject,
                            topic,
                            difficulty,
                            duration,
                            language: targetLanguage,
                            options: opts,
                            explanation: q.explanation || '',
                            sourceType: 'PDF',
                            sourceContent: `page_${pageIndex + 1}`,
                        });
                    }
                    
                    const extractionEndTime = Date.now();
                    console.log(`⏱️  Page ${i + 1} - Question extraction: ${((extractionEndTime - extractionStartTime) / 1000).toFixed(2)}s`);
                    
                    const pageEndTime = Date.now();
                    const pageDuration = (pageEndTime - pageStartTime) / 1000;
                    console.log(`⏱️  Page ${i + 1} - Total time: ${pageDuration.toFixed(2)}s`);
                    console.log(`✅ Page ${i + 1} completed${attempt > 1 ? ` (succeeded on attempt ${attempt})` : ''}!`);
                    console.log(`─────────────────────────────────────────────────────────`);
                    
                    return { pageIndex: i, questions, success: true, attempts: attempt };
                    
                } catch (error) {
                    lastError = error;
                    console.error(`❌ Page ${i + 1} attempt ${attempt}/${maxRetries} failed:`, error.message);
                    
                    // If this was the last attempt, return failure
                    if (attempt === maxRetries) {
                        const pageEndTime = Date.now();
                        const pageDuration = (pageEndTime - pageStartTime) / 1000;
                        console.log(`⏱️  Page ${i + 1} - Failed after ${maxRetries} attempts: ${pageDuration.toFixed(2)}s`);
                        console.log(`─────────────────────────────────────────────────────────`);
                        return { pageIndex: i, questions: [], success: false, error: error.message, attempts: maxRetries };
                    }
                    
                    // Wait a bit before retrying (exponential backoff)
                    const waitTime = attempt * 2000; // 2s, 4s
                    console.log(`⏳ Waiting ${waitTime/1000}s before retry...`);
                    await new Promise(resolve => setTimeout(resolve, waitTime));
                }
            }
            
            // This should never be reached, but just in case
            const pageEndTime = Date.now();
            const pageDuration = (pageEndTime - pageStartTime) / 1000;
            console.log(`⏱️  Page ${i + 1} - Failed after: ${pageDuration.toFixed(2)}s`);
            console.log(`─────────────────────────────────────────────────────────`);
            return { pageIndex: i, questions: [], success: false, error: lastError?.message || 'Unknown error', attempts: maxRetries };
        });

        // Wait for all pages to complete in parallel
        console.log(`⏳ Processing all ${totalPages} pages in parallel...\n`);
        const results = await Promise.all(pagePromises);

        // Sort results by page index and flatten questions
        results.sort((a, b) => a.pageIndex - b.pageIndex);
        
        let retriedPages = 0;
        let failedPages = [];
        
        results.forEach(result => {
            if (result.success) {
                all.push(...result.questions);
                if (result.attempts > 1) {
                    retriedPages++;
                    console.log(`✅ Page ${result.pageIndex + 1} succeeded after ${result.attempts} attempts`);
                }
            } else {
                failedPages.push(result.pageIndex + 1);
                console.error(`⚠️  Skipping page ${result.pageIndex + 1} due to error: ${result.error}`);
            }
        });

        // Calculate success rate
        const successCount = results.filter(r => r.success).length;
        console.log(`\n✅ Successfully processed ${successCount}/${totalPages} pages`);
        
        if (retriedPages > 0) {
            console.log(`🔄 ${retriedPages} page(s) required retry but succeeded`);
        }
        
        if (successCount < totalPages) {
            console.log(`⚠️  ${totalPages - successCount} page(s) failed after 3 attempts: ${failedPages.join(', ')}`);
        }
        
        const overallEndTime = Date.now();
        const totalDuration = (overallEndTime - overallStartTime) / 1000;
        const avgDuration = (totalDuration / totalPages).toFixed(2);
        
        console.log(`\n✅ PDF processing complete! Extracted ${all.length} questions from ${totalPages} pages.`);
        console.log(`📸 Saved ${savedPageImages.length} page images for preview.`);
        console.log(`\n📊 TIMING SUMMARY:`);
        console.log(`   Total processing time: ${totalDuration.toFixed(2)}s (${(totalDuration / 60).toFixed(2)} minutes)`);
        console.log(`   Average time per page: ${avgDuration}s`);
        console.log(`   Questions per minute: ${((all.length / totalDuration) * 60).toFixed(1)}`);
        console.log(`   Total questions extracted: ${all.length}`);
        
        return {
            questions: all,
            pageImages: savedPageImages
        };
    } catch (err) {
        console.error('PDF conversion failed:', err);
        throw err;
    }
    finally {
        // Cleanup temp dir
        if (tmpRoot) {
            try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch (_) { }
        }
    }
}

/**
 * Process direct image files (JPG, PNG, GIF, BMP, etc.) for MCQ generation
 */
async function processImageFile(fileBuffer, originalName) {
    console.log('🔄 Processing image file...');

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'imgx-'));
    const imagePath = path.join(tmpRoot, originalName);
    fs.writeFileSync(imagePath, fileBuffer);

    // Detect image format from file extension
    const fileExtension = originalName.toLowerCase().split('.').pop();
    const isPNG = fileExtension === 'png';
    const isGIF = fileExtension === 'gif';
    const isBMP = fileExtension === 'bmp';
    const isJPEG = ['jpg', 'jpeg'].includes(fileExtension);
    
    console.log(`📸 Image format detected: ${fileExtension.toUpperCase()}`);

    // Determine output format - prefer PNG for PNG input to preserve transparency, JPEG for others
    const outputFormat = isPNG ? 'png' : 'jpg';
    const compressedPath = path.join(tmpRoot, `compressed.${outputFormat}`);
    
    // Create sharp instance for processing
    let sharpInstance = sharp(imagePath)
        .resize(MAX_SIDE, MAX_SIDE, {
            fit: 'inside',
            withoutEnlargement: true,
            kernel: sharp.kernel.lanczos3 // Better resizing algorithm
        })
        .normalize() // Normalize brightness and contrast
        .sharpen({ sigma: 1, flat: 1, jagged: 2 }); // Sharpen to improve text clarity
    
    // Apply format-specific optimizations
    if (isPNG) {
        // For PNG: preserve format with high quality
        sharpInstance = sharpInstance.png({
            quality: 90, // PNG quality (0-100)
            compressionLevel: 6, // Balance between file size and speed
            progressive: true,
            adaptiveFiltering: true // Better compression for text
        });
        console.log('✅ Processing as PNG format (preserving transparency if present)');
    } else if (isGIF) {
        // For GIF: convert to JPEG (GIFs are usually not good for text recognition)
        sharpInstance = sharpInstance
            .jpeg({
                quality: JPEG_QUALITY_HANDWRITTEN,
                progressive: true,
                chromaSubsampling: '4:4:4',
                mozjpeg: true
            });
        const compressedPathJpg = path.join(tmpRoot, 'compressed.jpg');
        await sharpInstance.toFile(compressedPathJpg);
        console.log('✅ GIF converted to JPEG for better text recognition');
        return { tmpRoot, files: [compressedPathJpg] };
    } else if (isBMP) {
        // For BMP: convert to JPEG
        sharpInstance = sharpInstance
            .jpeg({
                quality: JPEG_QUALITY_HANDWRITTEN,
                progressive: true,
                chromaSubsampling: '4:4:4',
                mozjpeg: true
            });
        const compressedPathJpg = path.join(tmpRoot, 'compressed.jpg');
        await sharpInstance.toFile(compressedPathJpg);
        console.log('✅ BMP converted to JPEG for better text recognition');
        return { tmpRoot, files: [compressedPathJpg] };
    } else {
        // For JPEG/JPG: use JPEG with high quality
        sharpInstance = sharpInstance
            .jpeg({
                quality: JPEG_QUALITY_HANDWRITTEN, // Higher quality for handwritten text
                progressive: true,
                chromaSubsampling: '4:4:4', // Better color subsampling for text
                mozjpeg: true // Use mozjpeg for better compression
            });
        console.log('✅ Processing as JPEG format');
    }

    await sharpInstance.toFile(compressedPath);

    console.log(`✅ Image processed and optimized for handwritten text recognition (${outputFormat.toUpperCase()})`);

    return { tmpRoot, files: [compressedPath] };
}

/**
 * Extract MCQs from an image file using GPT-4o Vision
 */
async function extractMCQsFromImage(fileBuffer, originalName, options = {}) {
    const { tmpRoot, files } = await processImageFile(fileBuffer, originalName);
    const all = [];

    try {
        console.log('🔄 Processing image with AI...');

        const dataUri = fileToDataUri(files[0]);
        const targetLanguage = options.language || 'English';
        const systemInstructions = getSystemInstructions(targetLanguage);
        const messages = [
            { role: 'system', content: [{ type: 'text', text: systemInstructions }] },
            { role: 'user', content: buildUserContentForPage(0, dataUri, targetLanguage) }
        ];

        const pageJson = await aiService.callVisionJson(messages, { maxTokens: 40000 }); // Increased from 20000
        console.log(pageJson, "pageJsonnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn");
        // Log detailed token usage
        const usage = pageJson?.usage || {};
        console.log(`📊 Image Token Usage:`);
        console.log(`   Prompt tokens: ${usage.prompt_tokens || 0}`);
        console.log(`   Completion tokens: ${usage.completion_tokens || 0}`);
        console.log(`   Total tokens: ${usage.total_tokens || 0}`);

        const qs = Array.isArray(pageJson?.questions) ? pageJson.questions : [];
        console.log(`📝 Found ${qs.length} questions in image`);
        
        if (qs.length === 0) {
            console.warn('⚠️ WARNING: No questions extracted from image!');
            console.warn('💡 Possible reasons:');
            console.warn('   1. Image does not contain any MCQ questions');
            console.warn('   2. Handwriting is too unclear for AI to read');
            console.warn('   3. Questions are incomplete or cut off');
            console.warn('   4. AI vision model could not parse the handwritten text');
            console.warn('   5. Image quality may be too low even after enhancement');
            console.warn('📋 Check the raw AI response structure:', JSON.stringify(pageJson, null, 2).substring(0, 500));
        }

        for (const q of qs) {
            // Validate question before processing
            const questionText = String(q.questionText || '').trim();
            
            // Reject questions that are clearly answers or invalid
            if (!isValidQuestion(questionText)) {
                console.warn(`⚠️ Skipping invalid question: "${questionText.substring(0, 50)}..."`);
                continue;
            }

            // const subject = (q.subject && String(q.subject).trim()) || 'General Studies';
            const topic = (q.topic && String(q.topic).trim()) || 'Uncategorized';
            const difficulty = ['Easy', 'Medium', 'Hard'].includes(q.difficulty) ? q.difficulty : 'Medium';
            const duration = Number.isFinite(q.duration) ? q.duration : 60;

            // Normalize options: ensure exactly 4 and boolean isCorrect
            const opts = (Array.isArray(q.options) ? q.options : [])
                .slice(0, 4)
                .map((o, idx) => ({
                    text: (o?.text || `${'abcd'[idx]})`).trim(),
                    isCorrect: Boolean(o?.isCorrect)
                }));

            // Validate options - reject if all options are invalid placeholders
            const validOptions = opts.filter(opt => {
                const text = String(opt.text || '').toLowerCase();
                return text !== 'option not visible' && 
                       text !== 'option not available' && 
                       text !== 'option not clear' &&
                       text !== 'option not visible.' &&
                       text.length > 0;
            });

            // If less than 2 valid options, skip this question
            if (validOptions.length < 2) {
                console.warn(`⚠️ Skipping question with insufficient valid options: "${questionText.substring(0, 50)}..."`);
                continue;
            }

            while (opts.length < 4) {
                const idx = opts.length;
                opts.push({ text: `${'abcd'[idx]})`, isCorrect: false });
            }

            // Ensure exactly one correct (if multiple, keep first)
            const trueCount = opts.filter(o => o.isCorrect).length;
            if (trueCount !== 1) {
                let setFirst = false;
                for (const o of opts) {
                    if (o.isCorrect && !setFirst) { setFirst = true; }
                    else { o.isCorrect = false; }
                }
                if (!setFirst) opts[0].isCorrect = true;
            }

            // Format question text with proper line breaks
            const formattedQuestionText = formatQuestionText(questionText);

            all.push({
                questionText: formattedQuestionText,
                type: 'MCQ',
                // subject,
                topic,
                difficulty,
                duration,
                language: targetLanguage,
                options: opts,
                explanation: q.explanation || '',
                sourceType: 'PDF',
                sourceContent: originalName,
            });
        }

        console.log(`✅ Image processing complete! Extracted ${all.length} questions.`);
        return all;
    } finally {
        // Cleanup temp dir
        try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch (_) { }
    }
}

/**
 * Extract text from PDF buffer for answer evaluation using AI vision
 */
async function extractTextFromPdfBuffer(buffer) {
    try {
        console.log('🔄 Extracting text from PDF using AI vision...');

        // Validate PDF file first
        if (!isValidPDF(buffer)) {
            throw new Error('Invalid PDF file. Please ensure the file is a valid PDF document.');
        }

        const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pdfvision-'));
        const pdfPath = path.join(tmpRoot, 'input.pdf');
        fs.writeFileSync(pdfPath, buffer);

        console.log('📄 PDF saved to:', pdfPath);

        // Initialize Poppler for PDF conversion
        const poppler = new Poppler();

        // Convert PDF to images for AI vision processing
        const imageOptions = {
            jpegFile: true,
            resolutionXYAxis: 250,
            singleFile: false
        };

        console.log('🔄 Converting PDF to images for AI vision...');
        
        const outPrefix = path.join(tmpRoot, 'page');
        await poppler.pdfToCairo(pdfPath, outPrefix, imageOptions);

        // Get all image files
        const imageFiles = fs.readdirSync(tmpRoot)
            .filter(f => /^page-\d+\.jpg$/.test(f))
            .sort((a, b) => {
                const aNum = parseInt(a.match(/\d+/)[0]);
                const bNum = parseInt(b.match(/\d+/)[0]);
                return aNum - bNum;
            });

        console.log('🖼️ Found image files:', imageFiles);

        if (imageFiles.length === 0) {
            throw new Error('No images generated from PDF. The PDF might be corrupted.');
        }

        let extractedText = '';

        // Process each page with AI vision
        for (const imageFile of imageFiles) {
            console.log(`🔄 Processing ${imageFile} with AI vision...`);

            const imagePath = path.join(tmpRoot, imageFile);
            const dataUri = fileToDataUri(imagePath);

            const messages = [
                {
                    role: 'system',
                    content: [{
                        type: 'text',
                        text: 'You are an expert OCR assistant. Extract ALL text from this image of an answer document. Return only the extracted text content, preserving the original structure and formatting. Do not add any explanations or formatting.'
                    }]
                },
                {
                    role: 'user',
                    content: [
                        { type: 'text', text: 'Extract all text from this answer document image:' },
                        { type: 'image_url', image_url: { url: dataUri } }
                    ]
                }
            ];

            try {
                // Use vision call for text extraction (not JSON)
                const visionResult = await callVisionForText(messages);
                const pageText = visionResult || '';

                console.log(`🔍 Raw AI response for ${imageFile}:`, pageText.substring(0, 200) + '...');
                console.log(`🔍 Full AI response length:`, pageText.length);

                if (pageText.trim()) {
                    extractedText += pageText + '\n\n';
                    console.log(`✅ Extracted from ${imageFile}, length:`, pageText.length);
                } else {
                    console.log(`⚠️ No text extracted from ${imageFile}`);
                    console.log(`⚠️ AI response was empty or whitespace only`);
                }
            } catch (visionError) {
                console.error(`❌ AI vision failed for ${imageFile}:`, visionError);
                console.error(`❌ Vision error details:`, visionError.message);
            }
        }

        console.log('✅ AI vision extraction complete, total length:', extractedText.length);

        if (extractedText.trim().length === 0) {
            console.log('⚠️ Warning: No text extracted from PDF using AI vision.');
            console.log('💡 The PDF might be corrupted, unreadable, or contain only images without text.');
        }

        return extractedText.trim();
    } catch (error) {
        console.error('❌ AI vision text extraction failed:', error);
        
        // If it's an API limit error, provide fallback text
        if (error.message.includes('Key limit exceeded') || error.message.includes('403')) {
            console.log('🔄 API limit exceeded, using fallback text extraction');
            return generateFallbackTextExtraction();
        }
        
        throw error;
    } finally {
        // Cleanup temp dir
        try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch (_) { }
    }
}

/**
 * Extract text from image buffer for answer evaluation using AI vision
 */
async function extractTextFromImageBuffer(buffer, originalName) {
    try {
        console.log('🔄 Extracting text from image using AI vision...');

        const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'imgvision-'));
        const imagePath = path.join(tmpRoot, originalName);
        fs.writeFileSync(imagePath, buffer);

        console.log('🖼️ Image saved to:', imagePath);

        // Apply compression for optimal AI processing
        const compressedPath = path.join(tmpRoot, 'compressed.jpg');
        await sharp(imagePath)
            .resize(MAX_SIDE, MAX_SIDE, {
                fit: 'inside',
                withoutEnlargement: true
            })
            .jpeg({
                quality: JPEG_QUALITY,
                progressive: true,
                chromaSubsampling: '4:2:0',
                mozjpeg: true
            })
            .toFile(compressedPath);

        console.log('✅ Image compressed for AI processing');

        const dataUri = fileToDataUri(compressedPath);

        const messages = [
            {
                role: 'system',
                content: [{
                    type: 'text',
                    text: 'You are an expert OCR assistant. Extract ALL text from this image of an answer document. Return only the extracted text content, preserving the original structure and formatting. Do not add any explanations or formatting.'
                }]
            },
            {
                role: 'user',
                content: [
                    { type: 'text', text: 'Extract all text from this answer document image:' },
                    { type: 'image_url', image_url: { url: dataUri } }
                ]
            }
        ];

        const visionResult = await callVisionForText(messages);
        const extractedText = visionResult || '';

        console.log('✅ AI vision extraction complete, length:', extractedText.length);

        if (extractedText.trim().length === 0) {
            console.log('⚠️ Warning: No text extracted from image using AI vision.');
            console.log('💡 The image might be unreadable or contain only non-text content.');
        }

        return extractedText.trim();
    } catch (error) {
        console.error('❌ AI vision text extraction from image failed:', error);
        
        // If it's an API limit error, provide fallback text
        if (error.message.includes('Key limit exceeded') || error.message.includes('403')) {
            console.log('🔄 API limit exceeded, using fallback text extraction');
            return generateFallbackTextExtraction();
        }
        
        throw error;
    } finally {
        // Cleanup temp dir
        try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch (_) { }
    }
}

module.exports = {
    extractMCQsFromPDF,
    extractMCQsFromImage,
    extractTextFromPdfBuffer,
    extractTextFromImageBuffer,
};






