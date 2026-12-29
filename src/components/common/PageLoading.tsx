import { LoaderCircle } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';

/** 路由级代码分割的加载占位：导航栏与页脚保持常驻，只替换主内容区 */
export function PageLoading() {
  return (
    <PageContainer className="flex min-h-[420px] items-center justify-center py-16">
      <div className="flex flex-col items-center gap-3 text-muted-foreground">
        <LoaderCircle size={22} className="animate-spin text-primary-soft" />
        <span className="text-xs">正在加载页面…</span>
      </div>
    </PageContainer>
  );
}
