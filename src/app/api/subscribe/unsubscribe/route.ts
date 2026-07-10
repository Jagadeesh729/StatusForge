import { NextRequest } from 'next/server';
import { subscriberService } from '../../../../server/services/SubscriberService';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get('token');

  if (!token) {
    return new Response(
      renderHtml(
        'Missing Unsubscribe Token',
        'The unsubscribe token parameter is missing from the request URL.',
        true
      ),
      { headers: { 'content-type': 'text/html' }, status: 400 }
    );
  }

  try {
    await subscriberService.unsubscribe(token);
    return new Response(
      renderHtml(
        'Successfully Unsubscribed',
        'You have been successfully unsubscribed from system alert updates.',
        false
      ),
      { headers: { 'content-type': 'text/html' } }
    );
  } catch (err: any) {
    return new Response(
      renderHtml(
        'Unsubscribe Failed',
        err.message || 'The unsubscribe verification token is invalid or expired.',
        true
      ),
      { headers: { 'content-type': 'text/html' }, status: 400 }
    );
  }
}

function renderHtml(title: string, message: string, isError: boolean): string {
  const iconColor = isError ? '#ef4444' : '#10b981';
  const iconBg = isError ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)';
  const buttonBg = isError ? '#ef4444' : '#10b981';
  const buttonHover = isError ? '#dc2626' : '#059669';

  const iconSvg = isError
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>StatusForge | Unsubscribe</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&display=swap" rel="stylesheet">
  <style>
    body {
      font-family: 'Outfit', sans-serif;
      background-color: #09090b;
      color: #fafafa;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      padding: 20px;
      box-sizing: border-box;
    }
    .card {
      width: 100%;
      max-width: 440px;
      background-color: #18181b;
      border: 1px solid #27272a;
      border-radius: 16px;
      padding: 32px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.3);
      text-align: center;
      animation: zoomIn 0.3s ease-out;
    }
    @keyframes zoomIn {
      from { transform: scale(0.95); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }
    .icon {
      width: 48px;
      height: 48px;
      background-color: ${iconBg};
      color: ${iconColor};
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      margin-bottom: 20px;
    }
    h1 {
      font-size: 20px;
      font-weight: 700;
      margin: 0 0 12px 0;
      letter-spacing: -0.025em;
    }
    p {
      font-size: 13px;
      color: #a1a1aa;
      line-height: 1.6;
      margin: 0 0 24px 0;
    }
    .btn {
      display: inline-block;
      width: 100%;
      padding: 12px;
      background-color: ${buttonBg};
      color: white;
      text-decoration: none;
      font-weight: 600;
      font-size: 13px;
      border-radius: 8px;
      box-sizing: border-box;
      transition: background-color 0.2s;
    }
    .btn:hover {
      background-color: ${buttonHover};
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">
      ${iconSvg}
    </div>
    <h1>${title}</h1>
    <p>${message}</p>
    <a href="/" class="btn">Return to StatusForge</a>
  </div>
</body>
</html>
  `;
}
