import katex from 'katex';
import { Calculator, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

interface FormulaItem {
  latex: string;
  label: string;
}

interface FormulaGroup {
  category: string;
  emoji: string;
  items: FormulaItem[];
}

const FORMULA_GROUPS: FormulaGroup[] = [
  {
    category: 'พีชคณิต',
    emoji: '🧮',
    items: [
      { label: 'กำลังสองสมบูรณ์ (บวก)', latex: '(a+b)^2 = a^2 + 2ab + b^2' },
      { label: 'กำลังสองสมบูรณ์ (ลบ)', latex: '(a-b)^2 = a^2 - 2ab + b^2' },
      { label: 'ผลต่างกำลังสอง', latex: 'a^2 - b^2 = (a-b)(a+b)' },
      { label: 'ทฤษฎีบททวินาม', latex: '(a+b)^n = \\sum_{k=0}^{n} \\binom{n}{k} a^{n-k} b^{k}' },
      { label: 'สูตรสมการกำลังสอง', latex: 'x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}' },
    ],
  },
  {
    category: 'เรขาคณิต',
    emoji: '📐',
    items: [
      { label: 'พื้นที่สี่เหลี่ยมผืนผ้า', latex: 'A_{\\text{สี่เหลี่ยมผืนผ้า}} = \\text{กว้าง} \\times \\text{สูง}' },
      { label: 'พื้นที่สามเหลี่ยม', latex: 'A_{\\text{สามเหลี่ยม}} = \\tfrac{1}{2} bh' },
      { label: 'พื้นที่และเส้นรอบวงวงกลม', latex: 'A_{\\text{วงกลม}} = \\pi r^2 , \\quad C = 2\\pi r' },
      { label: 'ปริมาตรทรงกระบอก', latex: 'V_{\\text{ทรงกระบอก}} = \\pi r^2 h' },
      { label: 'ปริมาตรทรงกลม', latex: 'V_{\\text{ทรงกลม}} = \\tfrac{4}{3}\\pi r^3' },
    ],
  },
  {
    category: 'ตรีโกณมิติ',
    emoji: '📏',
    items: [
      { label: 'เอกลักษณ์พื้นฐาน', latex: '\\sin^2\\theta + \\cos^2\\theta = 1' },
      { label: 'แทนเจนต์', latex: '\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}' },
      { label: 'ผลบวกมุมของไซน์', latex: '\\sin(A+B) = \\sin A \\cos B + \\cos A \\sin B' },
      { label: 'กฎของไซน์', latex: '\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C}' },
    ],
  },
  {
    category: 'แคลคูลัส',
    emoji: '📈',
    items: [
      { label: 'อนุพันธ์ฟังก์ชันยกกำลัง', latex: '\\frac{d}{dx} x^n = n x^{n-1}' },
      { label: 'อนุพันธ์ sin และ e^x', latex: '\\frac{d}{dx} \\sin x = \\cos x , \\quad \\frac{d}{dx} e^x = e^x' },
      { label: 'ปริพันธ์ไม่จำกัดเขต', latex: '\\int x^n\\, dx = \\frac{x^{n+1}}{n+1} + C \\quad (n \\neq -1)' },
      { label: 'ทฤษฎีบทหลักมูลแคลคูลัส', latex: '\\int_a^b f(x)\\,dx = F(b) - F(a)' },
    ],
  },
  {
    category: 'สถิติและความน่าจะเป็น',
    emoji: '📊',
    items: [
      { label: 'ค่าเฉลี่ยเลขคณิต', latex: '\\bar{x} = \\frac{1}{n}\\sum_{i=1}^{n} x_i' },
      { label: 'ความแปรปรวนประชากร', latex: '\\sigma^2 = \\frac{1}{N}\\sum_{i=1}^{N}(x_i - \\mu)^2' },
      { label: 'ค่ามาตรฐาน (Z-score)', latex: 'Z = \\frac{X - \\mu}{\\sigma}' },
      { label: 'ความน่าจะเป็นยูเนียน', latex: 'P(A \\cup B) = P(A) + P(B) - P(A \\cap B)' },
    ],
  },
  {
    category: 'ทฤษฎีจำนวน',
    emoji: '🔢',
    items: [
      { label: 'ความสัมพันธ์ ห.ร.ม. และ ค.ร.น.', latex: '\\gcd(a,b) \\times \\operatorname{lcm}(a,b) = a b' },
      { label: 'สมภาค (Congruence)', latex: 'a \\equiv b \\pmod m \\iff m \\mid (a-b)' },
      { label: 'การแยกตัวประกอบเฉพาะ', latex: 'p \\text{ เขียนแยกตัวประกอบเฉพาะได้เป็น } p = q_1^{e_1} q_2^{e_2}\\cdots q_k^{e_k}' },
    ],
  },
];

function KatexFormula({ latex }: { latex: string }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: true,
        throwOnError: false,
      });
    } catch {
      return latex;
    }
  }, [latex]);

  return (
    <div
      className="overflow-x-auto py-1 text-slate-900 dark:text-slate-100"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function FormulasPage() {
  const [search, setSearch] = useState('');

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return FORMULA_GROUPS;
    return FORMULA_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (item) =>
          g.category.toLowerCase().includes(q) ||
          item.label.toLowerCase().includes(q) ||
          item.latex.toLowerCase().includes(q)
      ),
    })).filter((g) => g.items.length > 0);
  }, [search]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-white">
            <Calculator className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
            สูตรคณิตศาสตร์อ้างอิงด่วน
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            รวมสูตรพื้นฐานที่ใช้บ่อย สำหรับเปิดดูประกอบการอ่านใบงานและทำแบบฝึกหัด
          </p>
        </div>

        <div className="flex items-center rounded-xl border border-[#E4DFD1] bg-[#FFFDF8] px-3 py-2 shadow-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]">
          <Search className="mr-2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาสูตรหรือหมวด..."
            className="w-48 bg-transparent text-sm outline-none dark:text-white"
          />
        </div>
      </div>

      <div className="mt-6 space-y-6">
        {filteredGroups.map((group) => (
          <section
            key={group.category}
            className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-5 shadow-sm backdrop-blur-sm transition-colors duration-300 dark:border-[#1E3A5F] dark:bg-[#0E2038]/95"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {group.emoji} {group.category}
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {group.items.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-[#E4DFD1]/80 bg-[#F3EFE4]/55 p-3.5 dark:border-[#1E3A5F] dark:bg-[#0B192D]/80"
                >
                  <div className="mb-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {item.label}
                  </div>
                  <KatexFormula latex={item.latex} />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
