import { ArtifactHeader } from "./ArtifactHeader";

interface ArtifactViewerProps {
  title: string;
  description?: string;
  /** URL of a standalone HTML document (repo-hosted artifacts). */
  src?: string;
  /** Inline HTML (Cosmos-hosted artifacts). */
  html?: string;
}

/** An artifact that runs as its own document, in a sandboxed frame. */
export function ArtifactViewer({ title, description, src, html }: ArtifactViewerProps) {
  return (
    <div className="pb-16">
      <ArtifactHeader title={title} description={description} src={src} />
      <div className="page-container">
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-rule bg-white [color-scheme:light]">
          <iframe
            title={title}
            src={src}
            srcDoc={html}
            sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-downloads"
            className="block w-full border-0 bg-white"
            style={{ height: "calc(100vh - 12rem)", minHeight: "560px" }}
          />
        </div>
      </div>
    </div>
  );
}
