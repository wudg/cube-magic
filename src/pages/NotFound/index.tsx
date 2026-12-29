import { ArrowLeft } from 'lucide-react';
import { ButtonLink } from '@/components/common/ui/Button';
import { PageContainer } from '@/components/layout/PageContainer';
import { ROUTES } from '@/constants/config';

export function NotFound() {
  return (
    <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span className="font-mono text-6xl text-primary/40">404</span>
      <h1 className="mt-4 text-xl font-medium">这个页面还没有被还原</h1>
      <p className="mt-2 text-sm text-muted-foreground">你访问的地址不存在，回到首页继续吧。</p>
      <ButtonLink to={ROUTES.home} variant="secondary" className="mt-6">
        <ArrowLeft size={16} /> 返回首页
      </ButtonLink>
    </PageContainer>
  );
}
