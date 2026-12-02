import { SiteView } from '@/components/site/site-view';
import { buildTemplate } from '@/lib/templates';
import type { SiteDoc } from '@/lib/doc';
import { ScaledFrame } from './scaled-frame';

export function DocPreview({ doc, height, className }: { doc: SiteDoc; height: number; className?: string }) {
  return (
    <ScaledFrame height={height} className={className}>
      <SiteView doc={doc} page={doc.pages[0]} siteId="preview" basePath="" />
    </ScaledFrame>
  );
}

export function TemplatePreview({ id, name, height = 360, className }: { id: string; name: string; height?: number; className?: string }) {
  return <DocPreview doc={buildTemplate(id, name)} height={height} className={className} />;
}
