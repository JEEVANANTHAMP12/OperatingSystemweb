import type { Components } from "react-markdown";
import { Link } from "react-router-dom";

export const mdxComponents: Components = {
  a: ({ href = "", children, ...props }) => {
    if (href.startsWith("/")) {
      return (
        <Link
          to={href}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {children}
        </Link>
      );
    }

    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="font-medium text-foreground underline underline-offset-4"
        {...props}
      >
        {children}
      </a>
    );
  },
  table: ({ children, ...props }) => (
    <div className="my-6 overflow-x-auto">
      <table {...props}>{children}</table>
    </div>
  ),
};
