import type { ReactNode } from "react";

/** The public landing pages share the homepage's navy opening and pale content. */
export function PublicMasthead({ label, title, accent, description, children }: {
    label: string;
    title: string;
    accent?: string;
    description: string;
    children?: ReactNode;
}) {
    return (
        <header className="gvb-public-masthead">
            <div className="gvb-shell gvb-public-masthead-inner">
                <p className="gvb-public-kicker"><span aria-hidden="true" />{label}</p>
                <h1>{title}{accent && <> <em>{accent}</em></>}</h1>
                <p className="gvb-public-deck">{description}</p>
                {children && <div className="gvb-public-masthead-actions">{children}</div>}
            </div>
        </header>
    );
}
