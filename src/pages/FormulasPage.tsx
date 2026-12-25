import katex from 'katex';
import { Calculator, Search, Sigma } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getCustomFormulas } from '../lib/storageService';

interface FormulaItem {
  id?: string;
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
    category: 'พื้นฐานและร้อยละ',
    emoji: '🔢',
    items: [
      { label: 'อัตราส่วน', latex: 'a:b = \\frac{a}{b}' },
      { label: 'สัดส่วน', latex: '\\frac{a}{b} = \\frac{c}{d} \\iff ad = bc' },
      { label: 'ร้อยละ', latex: '\\text{ร้อยละ} = \\frac{\\text{ส่วนที่สนใจ}}{\\text{จำนวนทั้งหมด}} \\times 100' },
      { label: 'หาร้อยละของจำนวน', latex: 'p\\% \\text{ ของ } x = \\frac{p}{100}x' },
      { label: 'ร้อยละการเปลี่ยนแปลง', latex: '\\frac{\\text{ค่าใหม่}-\\text{ค่าเดิม}}{\\text{ค่าเดิม}} \\times 100\\%' },
      { label: 'อัตราเร็ว', latex: 'v = \\frac{s}{t}' },
      { label: 'ดอกเบี้ยอย่างง่าย', latex: 'I = Prt' },
    ],
  },
  {
    category: 'พีชคณิต',
    emoji: '🧮',
    items: [
      { label: 'กำลังสองสมบูรณ์ (บวก)', latex: '(a+b)^2 = a^2 + 2ab + b^2' },
      { label: 'กำลังสองสมบูรณ์ (ลบ)', latex: '(a-b)^2 = a^2 - 2ab + b^2' },
      { label: 'ผลต่างกำลังสอง', latex: 'a^2 - b^2 = (a-b)(a+b)' },
      { label: 'ผลบวกกำลังสาม', latex: 'a^3+b^3=(a+b)(a^2-ab+b^2)' },
      { label: 'ผลต่างกำลังสาม', latex: 'a^3-b^3=(a-b)(a^2+ab+b^2)' },
      { label: 'ทฤษฎีบททวินาม', latex: '(a+b)^n = \\sum_{k=0}^{n} \\binom{n}{k} a^{n-k} b^{k}' },
      { label: 'สมการเชิงเส้นตัวแปรเดียว', latex: 'ax+b=c \\Rightarrow x=\\frac{c-b}{a}, \\quad a\\neq 0' },
      { label: 'สูตรสมการกำลังสอง', latex: 'x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}' },
      { label: 'ตัวจำแนกของสมการกำลังสอง', latex: '\\Delta=b^2-4ac' },
      { label: 'ผลบวกและผลคูณของราก', latex: 'x_1+x_2=-\\frac{b}{a}, \\quad x_1x_2=\\frac{c}{a}' },
    ],
  },
  {
    category: 'เลขยกกำลังและราก',
    emoji: '⚡',
    items: [
      { label: 'คูณเลขยกกำลังฐานเดียวกัน', latex: 'a^m a^n=a^{m+n}' },
      { label: 'หารเลขยกกำลังฐานเดียวกัน', latex: '\\frac{a^m}{a^n}=a^{m-n}, \\quad a\\neq 0' },
      { label: 'ยกกำลังซ้อน', latex: '(a^m)^n=a^{mn}' },
      { label: 'ยกกำลังของผลคูณ', latex: '(ab)^n=a^n b^n' },
      { label: 'เลขยกกำลังศูนย์และจำนวนลบ', latex: 'a^0=1, \\quad a^{-n}=\\frac{1}{a^n}, \\quad a\\neq 0' },
      { label: 'รากที่ n ในรูปเลขยกกำลัง', latex: '\\sqrt[n]{a^m}=a^{\\frac{m}{n}}' },
      { label: 'ผลคูณของรากที่สอง', latex: '\\sqrt{a}\\sqrt{b}=\\sqrt{ab}, \\quad a,b\\geq 0' },
    ],
  },
  {
    category: 'เรขาคณิต',
    emoji: '📐',
    items: [
      { label: 'พื้นที่สี่เหลี่ยมผืนผ้า', latex: 'A=lw' },
      { label: 'พื้นที่สามเหลี่ยม', latex: 'A=\\tfrac{1}{2}bh' },
      { label: 'พื้นที่สี่เหลี่ยมคางหมู', latex: 'A=\\tfrac{1}{2}(a+b)h' },
      { label: 'ทฤษฎีบทพีทาโกรัส', latex: 'a^2+b^2=c^2' },
      { label: 'พื้นที่และเส้นรอบวงวงกลม', latex: 'A=\\pi r^2, \\quad C=2\\pi r' },
      { label: 'ความยาวส่วนโค้ง (องศา)', latex: 's=\\frac{\\theta}{360^\\circ}\\cdot 2\\pi r' },
      { label: 'พื้นที่ภาคของวงกลม (องศา)', latex: 'A=\\frac{\\theta}{360^\\circ}\\cdot \\pi r^2' },
      { label: 'ปริมาตรทรงสี่เหลี่ยมมุมฉาก', latex: 'V=lwh' },
      { label: 'ปริมาตรทรงปริซึม', latex: 'V=Bh' },
      { label: 'ปริมาตรทรงกระบอก', latex: 'V=\\pi r^2h' },
      { label: 'ปริมาตรทรงกรวย', latex: 'V=\\tfrac{1}{3}\\pi r^2h' },
      { label: 'ปริมาตรทรงกลม', latex: 'V=\\tfrac{4}{3}\\pi r^3' },
      { label: 'พื้นที่ผิวทรงกลม', latex: 'A=4\\pi r^2' },
    ],
  },
  {
    category: 'พิกัดและกราฟ',
    emoji: '📍',
    items: [
      { label: 'ความชันระหว่างสองจุด', latex: 'm=\\frac{y_2-y_1}{x_2-x_1}' },
      { label: 'สมการเส้นตรงแบบความชัน-จุดตัดแกน', latex: 'y=mx+c' },
      { label: 'สมการเส้นตรงแบบจุด-ความชัน', latex: 'y-y_1=m(x-x_1)' },
      { label: 'ระยะห่างระหว่างสองจุด', latex: 'd=\\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}' },
      { label: 'จุดกึ่งกลางของส่วนของเส้นตรง', latex: 'M=\\left(\\frac{x_1+x_2}{2},\\frac{y_1+y_2}{2}\\right)' },
      { label: 'สมการวงกลมศูนย์กลาง (h,k)', latex: '(x-h)^2+(y-k)^2=r^2' },
    ],
  },
  {
    category: 'ตรีโกณมิติ',
    emoji: '📏',
    items: [
      { label: 'เอกลักษณ์พื้นฐาน', latex: '\\sin^2\\theta + \\cos^2\\theta = 1' },
      { label: 'แทนเจนต์', latex: '\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}' },
      { label: 'sin และ cos ในสามเหลี่ยมมุมฉาก', latex: '\\sin\\theta=\\frac{\\text{ด้านตรงข้าม}}{\\text{ด้านตรงข้ามมุมฉาก}}, \\quad \\cos\\theta=\\frac{\\text{ด้านประชิด}}{\\text{ด้านตรงข้ามมุมฉาก}}' },
      { label: 'เอกลักษณ์ของ tan', latex: '1+\\tan^2\\theta=\\sec^2\\theta' },
      { label: 'ผลบวกมุมของไซน์', latex: '\\sin(A+B) = \\sin A \\cos B + \\cos A \\sin B' },
      { label: 'ผลบวกมุมของโคไซน์', latex: '\\cos(A+B)=\\cos A\\cos B-\\sin A\\sin B' },
      { label: 'กฎของไซน์', latex: '\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C}' },
      { label: 'กฎของโคไซน์', latex: 'c^2=a^2+b^2-2ab\\cos C' },
      { label: 'พื้นที่สามเหลี่ยมจากสองด้านและมุมระหว่างด้าน', latex: 'A=\\tfrac{1}{2}ab\\sin C' },
    ],
  },
  {
    category: 'ลำดับและอนุกรม',
    emoji: '🔁',
    items: [
      { label: 'พจน์ทั่วไปของลำดับเลขคณิต', latex: 'a_n=a_1+(n-1)d' },
      { label: 'ผลบวก n พจน์แรกของอนุกรมเลขคณิต', latex: 'S_n=\\frac{n}{2}(a_1+a_n)=\\frac{n}{2}[2a_1+(n-1)d]' },
      { label: 'พจน์ทั่วไปของลำดับเรขาคณิต', latex: 'a_n=a_1r^{n-1}' },
      { label: 'ผลบวก n พจน์แรกของอนุกรมเรขาคณิต', latex: 'S_n=a_1\\frac{1-r^n}{1-r}, \\quad r\\neq 1' },
      { label: 'ผลบวกอนุกรมเรขาคณิตอนันต์', latex: 'S_\\infty=\\frac{a_1}{1-r}, \\quad |r|<1' },
    ],
  },
  {
    category: 'สถิติและความน่าจะเป็น',
    emoji: '📊',
    items: [
      { label: 'ค่าเฉลี่ยเลขคณิต', latex: '\\bar{x} = \\frac{1}{n}\\sum_{i=1}^{n} x_i' },
      { label: 'ค่าเฉลี่ยถ่วงน้ำหนัก', latex: '\\bar{x}_w=\\frac{\\sum_{i=1}^{n}w_ix_i}{\\sum_{i=1}^{n}w_i}' },
      { label: 'ความแปรปรวนประชากร', latex: '\\sigma^2 = \\frac{1}{N}\\sum_{i=1}^{N}(x_i - \\mu)^2' },
      { label: 'ส่วนเบี่ยงเบนมาตรฐานประชากร', latex: '\\sigma=\\sqrt{\\frac{1}{N}\\sum_{i=1}^{N}(x_i-\\mu)^2}' },
      { label: 'ค่ามาตรฐาน (Z-score)', latex: 'Z = \\frac{X - \\mu}{\\sigma}' },
      { label: 'ความน่าจะเป็นยูเนียน', latex: 'P(A \\cup B) = P(A) + P(B) - P(A \\cap B)' },
      { label: 'เหตุการณ์ส่วนเติมเต็ม', latex: 'P(A^c)=1-P(A)' },
      { label: 'ความน่าจะเป็นแบบมีเงื่อนไข', latex: 'P(A\\mid B)=\\frac{P(A\\cap B)}{P(B)}, \\quad P(B)>0' },
      { label: 'ความน่าจะเป็นของเหตุการณ์อิสระ', latex: 'P(A\\cap B)=P(A)P(B)' },
      { label: 'เรียงสับเปลี่ยน', latex: '{}_nP_r=\\frac{n!}{(n-r)!}' },
      { label: 'จัดหมู่', latex: '{}_nC_r=\\binom{n}{r}=\\frac{n!}{r!(n-r)!}' },
    ],
  },
  {
    category: 'แคลคูลัส',
    emoji: '📈',
    items: [
      { label: 'อนุพันธ์ฟังก์ชันยกกำลัง', latex: '\\frac{d}{dx}x^n=nx^{n-1}' },
      { label: 'อนุพันธ์ของผลคูณ', latex: '\\frac{d}{dx}(fg)=f^{\\prime}g+fg^{\\prime}' },
      { label: 'อนุพันธ์ของผลหาร', latex: '\\frac{d}{dx}\\left(\\frac{f}{g}\\right)=\\frac{f^{\\prime}g-fg^{\\prime}}{g^2}' },
      { label: 'กฎลูกโซ่', latex: '\\frac{d}{dx}f(g(x))=f^{\\prime}(g(x))g^{\\prime}(x)' },
      { label: 'อนุพันธ์ sin, cos และ e^x', latex: '\\frac{d}{dx}\\sin x=\\cos x, \\quad \\frac{d}{dx}\\cos x=-\\sin x, \\quad \\frac{d}{dx}e^x=e^x' },
      { label: 'ปริพันธ์ของ x^n', latex: '\\int x^n\\,dx=\\frac{x^{n+1}}{n+1}+C, \\quad n\\neq -1' },
      { label: 'ปริพันธ์ของ 1/x', latex: '\\int \\frac{1}{x}\\,dx=\\ln|x|+C' },
      { label: 'ปริพันธ์ของ sin และ cos', latex: '\\int \\sin x\\,dx=-\\cos x+C, \\quad \\int \\cos x\\,dx=\\sin x+C' },
      { label: 'ทฤษฎีบทหลักมูลแคลคูลัส', latex: '\\int_a^b f(x)\\,dx=F(b)-F(a), \\quad F^{\\prime}=f' },
    ],
  },
  {
    category: 'ทฤษฎีจำนวน',
    emoji: '🔢',
    items: [
      { label: 'ความสัมพันธ์ ห.ร.ม. และ ค.ร.น.', latex: '\\gcd(a,b)\\cdot\\operatorname{lcm}(a,b)=|ab|' },
      { label: 'สมภาค (Congruence)', latex: 'a\\equiv b\\pmod m \\iff m\\mid(a-b)' },
      { label: 'การแยกตัวประกอบเฉพาะ', latex: 'n=p_1^{e_1}p_2^{e_2}\\cdots p_k^{e_k}' },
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
  const [selectedCategory, setSelectedCategory] = useState('ทั้งหมด');
  const [customGroups, setCustomGroups] = useState<FormulaGroup[]>([]);
  const [customFormulaError, setCustomFormulaError] = useState('');

  useEffect(() => {
    let mounted = true;
    getCustomFormulas()
      .then((formulas) => {
        if (!mounted) return;
        const grouped = new Map<string, FormulaItem[]>();
        formulas.forEach((formula) => {
          const items = grouped.get(formula.category) || [];
          items.push({ id: formula.id, label: formula.label, latex: formula.latex });
          grouped.set(formula.category, items);
        });
        setCustomGroups(
          Array.from(grouped, ([category, items]) => ({ category, emoji: '✨', items }))
        );
      })
      .catch((err) => {
        if (mounted) {
          setCustomFormulaError(err instanceof Error ? err.message : 'โหลดสูตรที่เพิ่มโดยแอดมินไม่สำเร็จ');
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const formulaGroups = useMemo(() => {
    const groups = FORMULA_GROUPS.map((group) => ({ ...group, items: [...group.items] }));
    customGroups.forEach((customGroup) => {
      const existingGroup = groups.find((group) => group.category === customGroup.category);
      if (existingGroup) {
        existingGroup.items.push(...customGroup.items);
      } else {
        groups.push(customGroup);
      }
    });
    return groups;
  }, [customGroups]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return formulaGroups
      .filter((group) => selectedCategory === 'ทั้งหมด' || group.category === selectedCategory)
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) =>
            !q ||
            group.category.toLowerCase().includes(q) ||
            item.label.toLowerCase().includes(q) ||
            item.latex.toLowerCase().includes(q)
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [formulaGroups, search, selectedCategory]);

  const visibleFormulaCount = filteredGroups.reduce((count, group) => count + group.items.length, 0);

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

      <section className="mt-6 rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/90 p-4 shadow-sm backdrop-blur-sm dark:border-[#1E3A5F] dark:bg-[#0E2038]/90">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            หมวดหมู่:
          </span>
          {['ทั้งหมด', ...formulaGroups.map((group) => group.category)].map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === category
                  ? 'bg-indigo-600 text-white shadow-sm dark:bg-sky-500 dark:text-slate-950'
                  : 'border border-[#E4DFD1] bg-[#F3EFE4]/70 text-slate-600 hover:bg-[#E8E2D2] dark:border-[#1E3A5F] dark:bg-[#0B192D] dark:text-slate-300 dark:hover:bg-[#132948]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
          <Sigma className="h-4 w-4" />
          แสดง {visibleFormulaCount} สูตร ใน {filteredGroups.length} หมวด
        </div>
      </section>

      {customFormulaError && (
        <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
          โหลดสูตรที่เพิ่มโดยแอดมินไม่สำเร็จ: {customFormulaError}
        </p>
      )}

      <div className="mt-6 space-y-6">
        {filteredGroups.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6CFC0] bg-[#FFFDF8]/90 p-10 text-center text-sm text-slate-500 dark:border-[#1E3A5F] dark:bg-[#0E2038]/90 dark:text-slate-400">
            ไม่พบสูตรที่ตรงกับคำค้นหา ลองเปลี่ยนคำค้นหรือเลือกหมวดอื่น
          </div>
        ) : (
          filteredGroups.map((group) => (
            <section
              key={group.category}
              className="rounded-2xl border border-[#E4DFD1] bg-[#FFFDF8]/95 p-5 shadow-sm backdrop-blur-sm transition-colors duration-300 dark:border-[#1E3A5F] dark:bg-[#0E2038]/95"
            >
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {group.emoji} {group.category}
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {group.items.map((item, index) => (
                  <div
                    key={item.id || `${item.label}-${index}`}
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
          ))
        )}
      </div>
    </div>
  );
}
