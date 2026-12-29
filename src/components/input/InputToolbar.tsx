import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Eraser,
  PlayCircle,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Card } from '@/components/common/ui/Card';
import { buttonStyles } from '@/components/common/ui/buttonStyles';
import { ROUTES } from '@/constants/config';
import { INPUT_FACE_ORDER } from '@/constants/input';
import { countInputFilled } from '@/core/input/InputMapper';
import { useCubeStore } from '@/stores/cubeStore';

/** 录入操作栏：上一面/下一面/清空/重置/自动填充/检查/进入还原 + 录入完成度 */
export function InputToolbar() {
  const navigate = useNavigate();
  const input = useCubeStore((s) => s.inputFacelets);
  const activeFace = useCubeStore((s) => s.activeFace);
  const setActiveFace = useCubeStore((s) => s.setActiveFace);
  const clearCurrentFace = useCubeStore((s) => s.clearCurrentFace);
  const resetInput = useCubeStore((s) => s.resetInput);
  const fillSolved = useCubeStore((s) => s.fillSolved);
  const fillRandomLegalCube = useCubeStore((s) => s.fillRandomLegalCube);
  const runValidation = useCubeStore((s) => s.runValidation);
  const validation = useCubeStore((s) => s.validation);

  const filled = countInputFilled(input);
  const percent = Math.round((filled / 54) * 100);
  const canSolve = validation?.valid === true;

  const stepFace = (delta: number) => {
    const i = INPUT_FACE_ORDER.indexOf(activeFace);
    const next = (i + delta + INPUT_FACE_ORDER.length) % INPUT_FACE_ORDER.length;
    setActiveFace(INPUT_FACE_ORDER[next]);
  };

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[14px] font-medium">录入进度与操作</h2>
        <span className="font-mono text-xs text-primary-soft">{filled} / 54</span>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">
        已录入 {filled} 个色块，剩余 {54 - filled} 个；六个中心块默认锁定，决定各面颜色归属。
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <button className={buttonStyles('secondary', 'sm')} onClick={() => stepFace(-1)}>
          <ArrowLeft size={14} /> 上一面
        </button>
        <button className={buttonStyles('secondary', 'sm')} onClick={() => stepFace(1)}>
          <ArrowRight size={14} /> 下一面
        </button>
        <button className={buttonStyles('secondary', 'sm')} onClick={clearCurrentFace}>
          <Eraser size={14} /> 清空当前面
        </button>
        <button className={buttonStyles('ghost', 'sm')} onClick={resetInput}>
          <RotateCcw size={14} /> 重置全部
        </button>
        <button className={buttonStyles('secondary', 'sm')} onClick={() => fillSolved()}>
          <Sparkles size={14} /> 填入完成态
        </button>
        <button className={buttonStyles('outline', 'sm')} onClick={() => fillRandomLegalCube(20)}>
          <Dices size={14} /> 自动填充测试魔方
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 border-t border-border/70 pt-4 sm:grid-cols-2">
        <button className={buttonStyles('primary', 'sm')} onClick={() => runValidation()}>
          <CheckCircle2 size={14} /> 检查魔方状态
        </button>
        <button
          className={buttonStyles('outline', 'sm')}
          disabled={!canSolve}
          title={canSolve ? '进入智能还原' : '请先通过 10 项合法性检查'}
          onClick={() => navigate(ROUTES.solve)}
        >
          <PlayCircle size={14} /> 进入还原
        </button>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">
        「自动填充测试魔方」生成的是真实随机合法打乱状态（由基础转动作用得到），不是固定答案。
      </p>
    </Card>
  );
}
