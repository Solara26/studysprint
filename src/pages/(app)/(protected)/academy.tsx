/**
 * Examination Academy (/academy) — Phase 4.
 *
 * One page, three views selected by query string (the same pattern
 * the room page uses with ?id=):
 *   /academy                          → hub: the three exam sections
 *   /academy?subject=<catalog name>   → subject page: syllabus
 *                                       checklist, exam format,
 *                                       marking guidance, practice
 *                                       routes, timed assessment
 *   /academy?view=analytics           → topic-level analytics
 *
 * All student data is the signed-in student's own records
 * (syllabus-progress, practice-sets, practice-attempts); the subject
 * structure comes from the curriculum data layer
 * (src/lib/curriculum), keyed by the exact catalog subject strings.
 */

import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useAuth, useQuery } from 'deepspace'
import type { PracticeAttempt, PracticeSet } from '../../../schemas/gia-schema'
import type { SyllabusProgress } from '../../../schemas/syllabus-schema'
import type { StudentProfile } from '../../../schemas/profiles-schema'
import { curriculumForSubject } from '../../../lib/curriculum'
import AcademyHub from '../../../components/academy/AcademyHub'
import SubjectView from '../../../components/academy/SubjectView'
import AcademyAnalytics from '../../../components/academy/AcademyAnalytics'

export default function AcademyPage() {
  const { userId } = useAuth()
  const uid = userId ?? '__none__'
  const [params] = useSearchParams()
  const subjectName = params.get('subject') ?? ''
  const view = params.get('view') ?? ''

  const { records: profiles } = useQuery<StudentProfile>('profiles', {
    where: { userId: uid },
  })
  const { records: progress } = useQuery<SyllabusProgress>('syllabus-progress', {
    where: { userId: uid },
    limit: 500,
  })
  const { records: attempts } = useQuery<PracticeAttempt>('practice-attempts', {
    where: { userId: uid },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 100,
  })
  const { records: sets } = useQuery<PracticeSet>('practice-sets', {
    where: { userId: uid },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 50,
  })

  const examTrack = profiles[0]?.data.examTrack ?? ''
  const subject = subjectName ? curriculumForSubject(subjectName) : undefined

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      {view === 'analytics' ? (
        <>
          <Link
            to="/academy"
            className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Academy hub
          </Link>
          <AcademyAnalytics
            attempts={attempts}
            progress={progress}
            examTrack={examTrack}
            userId={uid}
          />
        </>
      ) : subject ? (
        <>
          <Link
            to="/academy"
            className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All Academy subjects
          </Link>
          <SubjectView
            subject={subject}
            progress={progress}
            sets={sets.filter((s) => s.data.subject === subject.name)}
            attempts={attempts.filter((a) => a.data.subject === subject.name)}
            userId={uid}
          />
        </>
      ) : (
        <>
          {subjectName && (
            <p className="mb-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-2 text-sm text-destructive">
              “{subjectName}” isn&apos;t an Academy subject — here&apos;s the full directory instead.
            </p>
          )}
          <AcademyHub attempts={attempts} progress={progress} examTrack={examTrack} />
        </>
      )}
    </div>
  )
}
