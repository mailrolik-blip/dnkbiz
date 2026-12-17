import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import DashboardClient from '@/components/dashboard-client';
import { getOptionalCurrentUser } from '@/lib/auth';
import { buildAuthHref } from '@/lib/auth-intent';
import {
  aiMaturityLabel,
  automationLabel,
  businessSizeLabel,
  optionLabel,
} from '@/lib/business-diagnostic/labels';
import { getBusinessProfileSummary } from '@/lib/business-diagnostic/service';
import { getCatalogCoursesForViewer } from '@/lib/course-access';
import { getLearnerActivitySnapshot } from '@/lib/learner-activity';
import prisma from '@/lib/prisma';

export const metadata: Metadata = {
  title: 'Личный кабинет',
};

export default async function DashboardPage() {
  const user = await getOptionalCurrentUser();

  if (!user) {
    redirect(buildAuthHref('login', '/lk'));
  }

  const catalogCourses = await getCatalogCoursesForViewer(user.id, {
    includeHiddenAccessibleCourses: true,
  });
  const dashboardCourses = catalogCourses.filter((course) => course.status !== 'showcase');
  const activity = await getLearnerActivitySnapshot(
    user.id,
    {
      availableCourses: dashboardCourses.length,
      visibleCourseSlugs: dashboardCourses.map((course) => course.slug),
    }
  );

  const myCourses = catalogCourses.filter(
    (course) => (course.isOwned || course.isStarted) && !course.pendingOrder
  );
  const freeCourses = catalogCourses.filter(
    (course) => course.status === 'free' && !course.isStarted
  );
  const pendingCourses = catalogCourses.filter(
    (course) => course.status === 'paid' && Boolean(course.pendingOrder) && !course.isOwned
  );
  const paidCourses = catalogCourses.filter(
    (course) =>
      course.status === 'paid' &&
      !course.isOwned &&
      !course.pendingOrder &&
      !course.isStarted
  );
  const aiAssistantRequest = await prisma.aiAssistantRequest.findFirst({
    where: {
      userId: user.id,
    },
    orderBy: {
      createdAt: 'desc',
    },
    select: {
      businessType: true,
      createdAt: true,
      id: true,
      pain: true,
      status: true,
    },
  });
  const businessProfile = await getBusinessProfileSummary(user.id);
  const businessSignals = businessProfile.latestDiagnostic?.signals as
    | {
        automation_maturity?: string;
        ai_maturity?: string;
        business_size?: string;
      }
    | null
    | undefined;
  const businessProfileSummary = businessProfile.profile?.profileStatus === 'COMPLETE'
    ? {
        status: 'COMPLETE' as const,
        progress: 100,
        industryLabel:
          businessProfile.profile.industryKey === 'other'
            ? businessProfile.profile.industryOther || 'Другое'
            : optionLabel('industryKey', businessProfile.profile.industryKey),
        sizeLabel: businessSizeLabel(businessSignals?.business_size),
        automationLabel: automationLabel(businessSignals?.automation_maturity),
        aiLabel: aiMaturityLabel(businessSignals?.ai_maturity),
      }
    : businessProfile.activeDiagnostic
      ? {
          status: 'IN_PROGRESS' as const,
          progress: businessProfile.activeDiagnostic.completionPercent,
          industryLabel: null,
          sizeLabel: null,
          automationLabel: null,
          aiLabel: null,
        }
      : {
          status: 'NOT_STARTED' as const,
          progress: 0,
          industryLabel: null,
          sizeLabel: null,
          automationLabel: null,
          aiLabel: null,
        };

  return (
    <DashboardClient
      activity={activity}
      aiAssistantRequest={
        aiAssistantRequest
          ? {
              businessType: aiAssistantRequest.businessType,
              createdAt: aiAssistantRequest.createdAt.toISOString(),
              id: aiAssistantRequest.id,
              pain: aiAssistantRequest.pain,
              status: aiAssistantRequest.status,
            }
          : null
      }
      businessProfileSummary={businessProfileSummary}
      freeCourses={freeCourses}
      myCourses={myCourses}
      paidCourses={paidCourses}
      pendingCourses={pendingCourses}
      user={{
        email: user.email,
        name: user.name,
        role: user.role,
      }}
    />
  );
}
