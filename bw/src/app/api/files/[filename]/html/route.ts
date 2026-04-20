import { NextRequest, NextResponse } from "next/server";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;

    // Validate filename to prevent directory traversal
    if (!filename || filename.includes("..") || !filename.endsWith(".html")) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    const filePath = join("./output", filename);

    if (!existsSync(filePath)) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    let htmlContent = readFileSync(filePath, "utf-8");

    // Inject script to prevent navigation when in iframe
    const navigationPreventionScript = `
      <script>
        // Prevent navigation when in iframe
        if (window.parent !== window) {
          // Intercept all link clicks
          document.addEventListener('click', function(e) {
            if (e.target.tagName === 'A' && e.target.href) {
              e.preventDefault();
              e.stopPropagation();
              console.log('Navigation prevented:', e.target.href);
              return false;
            }
          });
          
          // Prevent form submissions that would navigate
          document.addEventListener('submit', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('Form submission prevented');
            return false;
          });
          
          // Prevent window.location changes
          const originalLocation = window.location;
          Object.defineProperty(window, 'location', {
            get: function() {
              return originalLocation;
            },
            set: function(val) {
              console.log('Location change prevented:', val);
              return false;
            }
          });
        }
      </script>
    `;

    // Inject the script before closing head tag, or at the beginning if no head tag
    if (htmlContent.includes("</head>")) {
      htmlContent = htmlContent.replace(
        "</head>",
        navigationPreventionScript + "</head>"
      );
    } else {
      htmlContent = navigationPreventionScript + htmlContent;
    }

    return new NextResponse(htmlContent, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("Error serving HTML file:", error);
    return NextResponse.json(
      { error: "Failed to serve HTML file" },
      { status: 500 }
    );
  }
}
