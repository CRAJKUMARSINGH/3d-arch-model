// A dependency-free BCF ("BIM Collaboration Format") writer. A .bcfzip is a zip
// of one folder per topic; each topic carries a `markup.bcf` (the issue) and a
// `viewpoint.bcfv` (where to look). This emits one topic per open exception, so
// a coordination report travels back into the model author's CAD/BIM tool.
import { createHash } from 'node:crypto';
import { zip } from './zip.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// A fixed stamp so two exports of the same run are byte-identical: a re-export
// updates the same topic instead of seeding a duplicate.
const STAMP = '2026-12-26T00:00:00Z';
const AUTHOR = 'AEC Forge';

// A stable, valid GUID seeded from the exception id — unique per exception, and
// identical between exports so the report is diffable.
export const guidFor = (id) => {
  const h = createHash('sha256').update(String(id)).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
};

// BCF coordinates are metres; the model works in millimetres.
const metres = (mm) => (Math.round(mm) / 1000).toFixed(3);

const XML = '<?xml version="1.0" encoding="UTF-8"?>\n';

const VERSION = `${XML}<Version VersionId="2.1"><DetailedVersion>2.1</DetailedVersion></Version>\n`;

const markup = (e, guid, date) => `${XML}<Markup>
  <Topic Guid="${guid}" TopicType="Clash" TopicStatus="Open">
    <Title>${esc(e.id)}</Title>
    <Description>${esc(`${e.serviceType} ${e.service} × ${e.hostType} ${e.host} — ${e.reason ?? 'open'}`)}</Description>
    <CreationDate>${date}</CreationDate>
    <CreationAuthor>${AUTHOR}</CreationAuthor>
  </Topic>
  <Comment Guid="${guidFor(`${e.id}:comment`)}">
    <Date>${date}</Date>
    <Author>${AUTHOR}</Author>
    <Comment>${esc(`Depth ${e.depth} mm, ${e.severity} conflict.`)}</Comment>
  </Comment>
</Markup>
`;

const viewpoint = (e, guid) => `${XML}<VisualizationInfo Guid="${guid}">
  <Components/>
  <OrthogonalCamera>
    <CameraViewPoint><X>${metres(e.at.x)}</X><Y>${metres(e.at.y)}</Y><Z>${metres(e.at.z)}</Z></CameraViewPoint>
    <CameraDirection><X>0</X><Y>0</Y><Z>-1</Z></CameraDirection>
    <CameraUpVector><X>0</X><Y>1</Y><Z>0</Z></CameraUpVector>
    <ViewToWorldScale>1</ViewToWorldScale>
  </OrthogonalCamera>
</VisualizationInfo>
`;

/** One topic per open exception → the .bcfzip bytes. */
export function buildBcf(exceptions = [], { date = STAMP } = {}) {
  const files = [{ name: 'bcf.version', data: VERSION }];
  for (const e of exceptions) {
    const guid = guidFor(e.id);
    files.push({ name: `${guid}/markup.bcf`, data: markup(e, guid, date) });
    files.push({ name: `${guid}/viewpoint.bcfv`, data: viewpoint(e, guid) });
  }
  return zip(files);
}
