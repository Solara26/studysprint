# StudySprint curriculum data layer

Plain, versioned, JSON-serializable data describing the exams
StudySprint prepares students for. Added in Phase 4 (Examination
Academy). This file documents the data contract so the layer can be
consumed by other StudySprint surfaces — and, later, by an
IslandExamGenius.org integration — without refactoring.

## Files

| File | Contents |
|---|---|
| `types.ts` | `CurriculumSubject`, `CurriculumTopic`, `TrackGuidance`, `ExamTrack` |
| `regents.ts` | NY Regents subjects + track guidance (pilot: Algebra I) |
| `csec.ts` | CSEC subjects + track guidance (pilot: Mathematics) |
| `cape.ts` | CAPE subjects + track guidance (pilot: Biology, Unit 1) |
| `index.ts` | Registry: `CURRICULUM_SUBJECTS`, `TRACK_GUIDANCE`, lookups |

## Data contract

- **Subject identity.** `CurriculumSubject.name` is the exact subject
  string from the app catalog (`src/lib/subjects.ts`) — e.g.
  `"CSEC Mathematics"`. Rooms, Gia practice sets and practice attempts
  all store that string; the Academy joins on it. Never invent a
  second spelling of a subject.
- **Stable IDs.** `CurriculumSubject.id` is a slug unique across
  tracks (`regents-algebra-i`, `csec-mathematics`, `cape-biology`).
  `CurriculumTopic.id` is a slug unique within its subject.
  `syllabus-progress` records store `(subject name, topicId)` pairs,
  so renaming a topic id orphans student checklist data — add new
  topics instead of renaming.
- **Serializability.** Entries contain only strings, numbers,
  booleans and arrays. No functions, no imports of app code. The whole
  registry can be `JSON.stringify`d as-is.
- **Coverage.** Every catalog subject except `Other / General Study`
  (not an exam subject) has an entry. Three pilots (Regents Algebra I,
  CSEC Mathematics, CAPE Biology Unit 1) carry full topic detail; the
  rest carry strand-level topic lists pending Karlene's teacher
  review (roadmap approval item A6).

## Student data that references this layer

| Collection | Reference |
|---|---|
| `syllabus-progress` | `subject` (catalog string) + `topicId` → per-topic status (`learning` / `confident`; no record = not started) |
| `practice-sets` / `practice-attempts` | `subject` (catalog string) + free-text `topic`; attempts add `timed` (1 = Academy timed mode) |

## IslandExamGenius.org integration points (future, not built)

Phase 4 deliberately stops at making this data *exportable*; nothing
here reads from or writes to islandexamgenius.org, and that site is
not modified. When the integration is approved, the intended seams
are:

1. **Curriculum export.** Serialize `CURRICULUM_SUBJECTS` +
   `TRACK_GUIDANCE` (e.g. a build-time JSON dump of this folder) as
   the shared syllabus source, so both products list identical
   subjects and topics. Subject identity = the catalog string;
   topic identity = `(subjectId, topicId)`.
2. **Question bank alignment.** Island Exam Genius questions can be
   tagged with the same `(subjectId, topicId)` pair, letting
   StudySprint's Academy link a topic straight to matching bank
   questions and letting practice attempts from either product be
   compared per topic.
3. **Progress portability.** A student's `syllabus-progress` and
   per-topic practice accuracy (from `practice-attempts`) are plain
   records keyed by catalog subject + topic id — an export/import of
   those two shapes is all a cross-product progress sync needs.
4. **Exam dates.** Neither product yet owns a per-year exam-date
   table. When one is created, it belongs beside this layer (keyed by
   track + subject id + year) rather than inside either app's UI code.
