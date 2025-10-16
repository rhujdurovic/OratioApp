import express from 'express';
import cors from 'cors';
import { Resend } from 'resend';

const app = express();
app.use(cors());
app.use(express.json());

// ---- HARDCODED SECRETS ----
const RESEND_API_KEY = 're_WiKMFWXR_3QdfFyi9JVZjdtRidBZcstdc';
const FROM_EMAIL = 'noreply@oratio.ba';
const FROM_NAME = 'Oratio Absence Reporter';
const DEFAULT_RECIPIENTS = ['ruzdija.hujdurovic@oratio.ba', 'florian.koenig@oratio.ba', 'anela.pasalic@oratio.ba', 'd.drasko@oratio.ba'];

const resend = new Resend(RESEND_API_KEY);

app.get('/', (_req, res) => res.json({ ok: true }));

app.post('/submit', async (req, res) => {
  try {
    const { email, project, reason, startAt, endAt, notes, platform } = req.body || {};

    if (!email || !/[^@\s]+@[^@\s]+\.[^@\s]+/.test(email)) return res.status(400).json({ error: 'Invalid e-mail' });
    if (!project) return res.status(400).json({ error: 'Missing project' });
    if (!reason) return res.status(400).json({ error: 'Missing reason' });
    if (!startAt || !endAt) return res.status(400).json({ error: 'Missing start/end' });

    const start = new Date(startAt);
    const end = new Date(endAt);
    if (end <= start) return res.status(400).json({ error: 'End must be after start' });

    const subject = `[Absence] ${project} – ${reason} (${fmt(start)} → ${fmt(end)})`;
    const html = renderHtml({ email, project, reason, start, end, notes, platform });

    await resend.emails.send({
      from: `${FROM_NAME} <${FROM_EMAIL}>`,
      to: DEFAULT_RECIPIENTS,
      subject,
      html,
      replyTo: email,
    });

    res.json({ ok: true });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: 'Failed to send e-mail' });
  }
});

function fmt(d: Date) { return d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC'; }

function renderHtml({ email, project, reason, start, end, notes, platform }: any) {
  return `
  <div style="font-family:system-ui,Arial;line-height:1.5;color:#111">
    <h2>Absence notification</h2>
    <p><strong>Employee e-mail:</strong> ${email}</p>
    <p><strong>Project:</strong> ${project}</p>
    <p><strong>Reason:</strong> ${reason}</p>
    <p><strong>Start:</strong> ${start}</p>
    <p><strong>End:</strong> ${end}</p>
    ${notes ? `<p><strong>Notes:</strong> ${notes}</p>` : ''}
    <hr/>
    <p style="font-size:12px;color:#6b7280">Sent via Oratio Absence Reporter (${platform || 'unknown'})</p>
  </div>`;
}

// Export for serverless (Netlify Functions)
export default app;

// For local development
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`API listening on :${PORT}`));
}
