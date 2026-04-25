import Papa from 'papaparse'
import type { ImportWord } from '../types'

export function parseCSV(csvText: string): ImportWord[] {
  const result = Papa.parse(csvText, { header: true, skipEmptyLines: true })
  const headers = result.meta.fields || []
  const hasHeader = headers.some(h => ['word', 'meaning', 'example', 'note'].includes(h))

  if (hasHeader) {
    return result.data.map((row: any) => ({
      word: (row.word || row.Word || '').trim(),
      meaning: (row.meaning || row.Meaning || row.translation || row.Translation || '').trim(),
      example: (row.example || row.Example || row.sentence || row.Sentence || '').trim(),
      note: (row.note || row.Note || row.comment || row.Comment || '').trim(),
    })).filter(w => w.word)
  }

  // No header - treat as plain text lines
  return parsePlainText(csvText)
}

export function parseJSON(jsonText: string): ImportWord[] {
  try {
    const data = JSON.parse(jsonText)
    if (!Array.isArray(data)) return []
    return data.map((item: any) => ({
      word: (item.word || item.Word || '').trim(),
      meaning: (item.meaning || item.Meaning || item.translation || '').trim(),
      example: (item.example || item.Example || item.sentence || '').trim(),
      note: (item.note || item.Note || item.comment || '').trim(),
    })).filter(w => w.word)
  } catch {
    return []
  }
}

export function parsePlainText(text: string): ImportWord[] {
  return text
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .map(line => {
      const parts = line.split(',').map(p => p.trim())
      return {
        word: parts[0] || '',
        meaning: parts[1] || '',
        example: parts[2] || '',
        note: parts[3] || '',
      }
    })
    .filter(w => w.word)
}

export function parseAutoImport(text: string): ImportWord[] {
  const trimmed = text.trim()
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    return parseJSON(trimmed)
  }
  if (trimmed.includes('word') && trimmed.includes('meaning') && trimmed.includes(',')) {
    return parseCSV(trimmed)
  }
  return parsePlainText(trimmed)
}
