import { WorkspaceShell } from "@/components/workspace-shell";
import pageStyles from "@/components/workspace-page.module.css";
import { createClaimDocumentAction } from "./actions";
import { formatDateTime, getWorkspaceContext } from "@/lib/mvp/workspace";

type DocumentRow = {
  id: string;
  document_type: string;
  file_name: string;
  storage_path: string;
  mime_type: string | null;
  size_bytes: number;
  created_at: string;
  claims?: { claim_number: string } | { claim_number: string }[] | null;
};

type ClaimOption = {
  id: string;
  claim_number: string;
};

export default async function DocumentsPage() {
  const context = await getWorkspaceContext({ requireUser: true });

  const [documentsResult, claimsResult] = await Promise.all([
    context.db
      .from("claim_documents")
      .select("id, document_type, file_name, storage_path, mime_type, size_bytes, created_at, claims(claim_number)")
      .order("created_at", { ascending: false })
      .limit(10),
    context.db
      .from("claims")
      .select("id, claim_number")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const documents = (documentsResult.data ?? []) as DocumentRow[];
  const claims = (claimsResult.data ?? []) as ClaimOption[];

  return (
    <WorkspaceShell
      currentPath="/documents"
      title="Documents"
      description="Document metadata route scaffold for claim attachments. Storage upload plumbing can be layered onto this page later."
      userLabel={context.profile?.fullName || context.user?.email || context.user?.id || "Unknown"}
      organizationLabel={context.organization?.name || "No active organization"}
      roleLabel={context.membership?.role || "Authenticated"}
    >
      <div className={pageStyles.stack}>
        <section className={pageStyles.metrics}>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Documents</span>
            <strong className={pageStyles.metricValue}>{documents.length}</strong>
            <span className={pageStyles.metricHint}>Recent linked records</span>
          </article>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Claims available</span>
            <strong className={pageStyles.metricValue}>{claims.length}</strong>
            <span className={pageStyles.metricHint}>Targets for new attachments</span>
          </article>
        </section>

        <section className={pageStyles.twoColumn}>
          <article className={pageStyles.panel}>
            <div className={pageStyles.panelHeader}>
              <h3>Attachment records</h3>
              <p>Server-rendered from `claim_documents`.</p>
            </div>
            {documents.length ? (
              <ul className={pageStyles.list}>
                {documents.map((document) => (
                  <li key={document.id} className={pageStyles.listItem}>
                    <p className={pageStyles.listTitle}>{document.file_name}</p>
                    <p className={pageStyles.listMeta}>
                      {document.document_type} · {formatSize(document.size_bytes)} · {formatDateTime(document.created_at)}
                    </p>
                    <div className={pageStyles.pillRow}>
                      <span className={pageStyles.pill}>{getClaimNumber(document.claims) || "Claim pending"}</span>
                      <span className={pageStyles.pill}>{document.mime_type || "Mime type not set"}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={pageStyles.empty}>No claim documents are visible yet.</p>
            )}
          </article>

          <article className={pageStyles.panel}>
            <div className={pageStyles.panelHeader}>
              <h3>Add metadata record</h3>
              <p>Server Action insert into `claim_documents`.</p>
            </div>
            <form action={createClaimDocumentAction} className={pageStyles.form}>
              <div className={pageStyles.field}>
                <label htmlFor="claim_id">Claim</label>
                <select id="claim_id" name="claim_id" className={pageStyles.select} defaultValue="" required>
                  <option value="" disabled>
                    Select claim
                  </option>
                  {claims.map((claim) => (
                    <option key={claim.id} value={claim.id}>
                      {claim.claim_number}
                    </option>
                  ))}
                </select>
              </div>
              <div className={pageStyles.fieldGrid}>
                <div className={pageStyles.field}>
                  <label htmlFor="document_type">Document type</label>
                  <input id="document_type" name="document_type" className={pageStyles.input} placeholder="EOB" required />
                </div>
                <div className={pageStyles.field}>
                  <label htmlFor="file_name">File name</label>
                  <input id="file_name" name="file_name" className={pageStyles.input} placeholder="eob.pdf" required />
                </div>
              </div>
              <div className={pageStyles.fieldGrid}>
                <div className={pageStyles.field}>
                  <label htmlFor="storage_path">Storage path</label>
                  <input id="storage_path" name="storage_path" className={pageStyles.input} placeholder="claims/clm-1001/eob.pdf" required />
                </div>
                <div className={pageStyles.field}>
                  <label htmlFor="mime_type">Mime type</label>
                  <input id="mime_type" name="mime_type" className={pageStyles.input} placeholder="application/pdf" />
                </div>
              </div>
              <div className={pageStyles.field}>
                <label htmlFor="size_bytes">Size in bytes</label>
                <input id="size_bytes" name="size_bytes" type="number" min="0" className={pageStyles.input} defaultValue="0" />
              </div>
              <button type="submit" className={pageStyles.button} disabled={!claims.length}>
                Save metadata
              </button>
            </form>
          </article>
        </section>
      </div>
    </WorkspaceShell>
  );
}

function getClaimNumber(value: { claim_number: string } | { claim_number: string }[] | null | undefined) {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? value[0]?.claim_number ?? null : value.claim_number;
}

function formatSize(sizeInBytes: number) {
  if (sizeInBytes < 1024) {
    return `${sizeInBytes} B`;
  }

  if (sizeInBytes < 1024 * 1024) {
    return `${(sizeInBytes / 1024).toFixed(1)} KB`;
  }

  return `${(sizeInBytes / (1024 * 1024)).toFixed(1)} MB`;
}
