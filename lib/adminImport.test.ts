import test from 'node:test'
import assert from 'node:assert/strict'
import { contentTemplate, groupFiles, parseContentCsv, parseCsv, parseQuestionCsv, questionTemplate, splitChoice, toCsv } from './adminImport.ts'

test('CSV: quotes, embedded separators and newlines, BOM and semicolon separator', () => {
  assert.deepEqual(parseCsv('\uFEFFa,b\r\n"x, ""y""","1\n2"\r\n'), [['a', 'b'], ['x, "y"', '1\n2']])
  assert.deepEqual(parseCsv('a;b\n1,5;2'), [['a', 'b'], ['1,5', '2']])
  const rows = [['a', 'b,"c"'], ['l1\nl2', 'z']]
  assert.deepEqual(parseCsv(toCsv(rows)), rows)
})

test('both templates import cleanly as drafts', () => {
  const [c] = parseContentCsv(contentTemplate())
  assert.deepEqual(c.errors, [])
  assert.equal(c.value!.category, 'stories'); assert.equal(c.value!.status, 'draft')
  const [q] = parseQuestionCsv(questionTemplate())
  assert.deepEqual(q.errors, [])
  assert.equal(q.value!.answer, 0); assert.deepEqual(q.value!.choices[0], { emoji: '🐟', text: 'السمكة' })
})

test('Arabic digits and spelling variants are accepted', () => {
  const [r] = parseContentCsv('العنوان,النوع,العمر من,العمر الى,الحاله\nقصة,قصص,٢,١٠,منشور')
  assert.deepEqual(r.errors, [])
  assert.equal(r.value!.ageMin, 2); assert.equal(r.value!.ageMax, 10); assert.equal(r.value!.status, 'published')
})

test('bad rows are reported with their line and not imported', () => {
  const rows = parseContentCsv('العنوان,النوع,العمر من,العمر إلى,رابط الصوت\nأ,القصص,1,5,\n\nب,فيلم,8,3,http://x\n,القصص,2,3,')
  assert.deepEqual(rows.map(r => r.line), [2, 4, 5])
  assert.ok(rows.every(r => !r.value && r.errors.length))
  assert.equal(rows[1].errors.length, 3)
  assert.throws(() => parseContentCsv('name\nx'), /العنوان/)
})

test('question answer must point at a choice', () => {
  const head = 'السؤال,خيار 1,خيار 2,خيار 3,رقم الإجابة\n'
  assert.equal(parseQuestionCsv(head + 'س,أ,ب,,3')[0].value, undefined)
  assert.equal(parseQuestionCsv(head + 'س,أ,,ج,2')[0].value, undefined)
  assert.equal(parseQuestionCsv(head + 'س,أ,ب,ج,3')[0].value!.answer, 2)
  assert.deepEqual(splitChoice('5'), { text: '5' })
  assert.deepEqual(splitChoice('🇸🇩 السودان'), { emoji: '🇸🇩', text: 'السودان' })
})

test('audio and image with the same name become one item', () => {
  const f = (name: string, type = '') => ({ name, type })
  const { groups, rejected } = groupFiles([f('قصة_الأسد.mp3'), f('قصة الاسد.jpg', 'image/jpeg'), f('نشيد.m4a'), f('notes.txt'), f('نشيد.mp3')])
  assert.equal(groups.length, 2)
  assert.ok(groups[0].audio && groups[0].image)
  assert.equal(rejected.length, 2)
})
