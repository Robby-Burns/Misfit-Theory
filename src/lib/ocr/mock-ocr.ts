/**
 * Mock OCR Processor (SPEC-001 §11, D-017)
 * 
 * Local development implementation that simulates OCR extraction with
 * per-element confidence scores and synthetic conflicts.
 * Replaced by real Vision API in production.
 */


export interface PerElementConfidence {
  problem_number: 'high' | 'medium' | 'low';
  printed_equation: 'high' | 'medium' | 'low';
  handwritten_work: 'high' | 'medium' | 'low';
  critical_symbols: 'high' | 'medium' | 'low';
  diagram_labels: 'high' | 'medium' | 'low';
}

export interface OcrExtractionResult {
  rawOcrJson: Record<string, unknown>;
  perElementConfidence: PerElementConfidence;
  hasSemanticConflict: boolean;
  conflictReason: string | null;
  items: Array<{
    problemNumber: string | null;
    rawText: string;
    confidence: 'high' | 'medium' | 'low';
    boundingBox: { x: number; y: number; width: number; height: number };
    perElementConfidence: PerElementConfidence;
    hasSemanticConflict: boolean;
    conflictReason: string | null;
  }>;
  ocrJobDurationMs: number;
}

/**
 * Simulates OCR processing with realistic confidence distributions.
 * Uses the uploaded image's objectKey as a seed for deterministic results.
 */
export async function processWorksheetOcr(
  objectKey: string,
  _familyId: string,
  _childId: string
): Promise<OcrExtractionResult> {
  // Simulate processing delay
  await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 1000));
  
  const startTime = Date.now();
  
  // Deterministic seed from objectKey
  const seed = hashString(objectKey);
  
  // Generate 3 problems with mixed confidence (matching golden fixture structure)
  const items = generateMixedConfidenceItems(seed);
  
  // Overall confidence is the lowest across all items/elements
  const allConfidences = items.flatMap(item => Object.values(item.perElementConfidence));
  const hasLow = allConfidences.includes('low');
  const hasMedium = allConfidences.includes('medium');
  
  const overallPerElementConfidence: PerElementConfidence = {
    problem_number: hasLow ? 'low' : hasMedium ? 'medium' : 'high',
    printed_equation: hasLow ? 'low' : hasMedium ? 'medium' : 'high',
    handwritten_work: hasLow ? 'low' : hasMedium ? 'medium' : 'high',
    critical_symbols: hasLow ? 'low' : hasMedium ? 'medium' : 'high',
    diagram_labels: 'high',
  };
  
  const hasSemanticConflict = items.some(item => item.hasSemanticConflict);
  const conflictReason = hasSemanticConflict 
    ? 'OCR-SymPy parser conflict: unrecognized symbol in handwritten work' 
    : null;
  
  const rawOcrJson = {
    version: '1.0',
    engine: 'mock-ocr-v1',
    processedAt: new Date().toISOString(),
    items: items.map(item => ({
      problemNumber: item.problemNumber,
      rawText: item.rawText,
      confidence: item.confidence,
      boundingBox: item.boundingBox,
      perElementConfidence: item.perElementConfidence,
      hasSemanticConflict: item.hasSemanticConflict,
      conflictReason: item.conflictReason,
    })),
  };
  
  const ocrJobDurationMs = Date.now() - startTime;
  
  return {
    rawOcrJson,
    perElementConfidence: overallPerElementConfidence,
    hasSemanticConflict,
    conflictReason,
    items,
    ocrJobDurationMs,
  };
}

function generateMixedConfidenceItems(_seed: number): OcrExtractionResult['items'] {
  
  // Problem 1: High confidence printed equation
  const problem1: OcrExtractionResult['items'][0] = {
    problemNumber: '1',
    rawText: '3x + 5 = 20',
    confidence: 'high',
    boundingBox: { x: 0.1, y: 0.15, width: 0.8, height: 0.25 },
    perElementConfidence: {
      problem_number: 'high',
      printed_equation: 'high',
      handwritten_work: 'high',
      critical_symbols: 'high',
      diagram_labels: 'high',
    },
    hasSemanticConflict: false,
    conflictReason: null,
  };
  
  // Problem 2: Low confidence critical symbol (handwritten minus sign)
  const problem2: OcrExtractionResult['items'][0] = {
    problemNumber: '2',
    rawText: '2x - 7 = 15',
    confidence: 'low',
    boundingBox: { x: 0.1, y: 0.45, width: 0.8, height: 0.25 },
    perElementConfidence: {
      problem_number: 'high',
      printed_equation: 'medium',
      handwritten_work: 'medium',
      critical_symbols: 'low',
      diagram_labels: 'high',
    },
    hasSemanticConflict: false,
    conflictReason: null,
  };
  
  // Problem 3: OCR-SymPy conflict (handwritten exponent misread)
  const problem3: OcrExtractionResult['items'][0] = {
    problemNumber: '3',
    rawText: 'x2 + 4x + 4 = 0', // Missing ^ for exponent
    confidence: 'medium',
    boundingBox: { x: 0.1, y: 0.75, width: 0.8, height: 0.25 },
    perElementConfidence: {
      problem_number: 'high',
      printed_equation: 'medium',
      handwritten_work: 'low',
      critical_symbols: 'medium',
      diagram_labels: 'high',
    },
    hasSemanticConflict: true,
    conflictReason: 'OCR-SymPy parser conflict: exponent notation ambiguous',
  };
  
  return [problem1, problem2, problem3];
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

function createSeededRng(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/**
 * Validates uploaded file magic bytes (SPEC-001 §11, D-017)
 */
export function validateImageFile(buffer: Buffer): { valid: boolean; contentType: string | null; error?: string } {
  if (buffer.length > 10 * 1024 * 1024) {
    return { valid: false, contentType: null, error: 'File exceeds 10MB limit' };
  }
  
  // JPEG: FF D8 FF
  if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) {
    return { valid: true, contentType: 'image/jpeg' };
  }
  
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47 &&
    buffer[4] === 0x0D && buffer[5] === 0x0A && buffer[6] === 0x1A && buffer[7] === 0x0A
  ) {
    return { valid: true, contentType: 'image/png' };
  }
  
  // WebP: RIFF....WEBP (52 49 46 46 ... 57 45 42 50)
  if (
    buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
    buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50
  ) {
    return { valid: true, contentType: 'image/webp' };
  }
  
  return { valid: false, contentType: null, error: 'Unsupported file type. Please upload JPEG, PNG, or WebP.' };
}
