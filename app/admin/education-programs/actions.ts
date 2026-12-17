'use server';

import { Prisma } from '@prisma/client';
import { redirect } from 'next/navigation';

import { getOptionalCurrentUser } from '@/lib/auth';
import { buildAuthHref } from '@/lib/auth-intent';
import { normalizeProgramTitle, parseEducationRegistry, saveEducationDrafts } from '@/lib/education-registry.mjs';
import prisma from '@/lib/prisma';

const catalogPath = '/admin/education-programs';

export async function importEducationRegistry(form: FormData) {
  const user = await getOptionalCurrentUser();
  if (!user) redirect(buildAuthHref('login', catalogPath));
  if (user.role !== 'ADMIN') redirect('/lk');

  const file = form.get('registry');
  if (!(file instanceof File) || file.size === 0 || file.size > 200_000) {
    redirect(`${catalogPath}?result=import-invalid`);
  }
  try {
    await saveEducationDrafts(prisma, parseEducationRegistry(await file.text()));
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      redirect(`${catalogPath}?result=duplicate`);
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) throw error;
    redirect(`${catalogPath}?result=import-invalid`);
  }
  redirect(`${catalogPath}?result=imported`);
}

function textField(form: FormData, name: string, limit: number) {
  const raw = form.get(name);
  if (typeof raw !== 'string' || raw.trim().length > limit) {
    redirect(`${catalogPath}?result=invalid`);
  }
  return raw.trim();
}

export async function saveEducationProgram(id: number | null, form: FormData) {
  const user = await getOptionalCurrentUser();
  if (!user) redirect(buildAuthHref('login', catalogPath));
  if (user.role !== 'ADMIN') redirect('/lk');

  const registryCode = textField(form, 'registryCode', 100).normalize('NFKC').toUpperCase();
  const title = textField(form, 'title', 200);
  const normalizedTitle = normalizeProgramTitle(title);
  const courseValue = textField(form, 'courseId', 10);
  const priceValue = textField(form, 'proposedPriceRub', 10);
  const courseId = courseValue ? Number(courseValue) : null;
  const proposedPriceRub = priceValue ? Number(priceValue) : null;
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._/-]*$/u.test(registryCode) ||
      registryCode.length > 100 || !normalizedTitle ||
      (courseId !== null && (!/^\d+$/.test(courseValue) || courseId < 1 || courseId > 2147483647)) ||
      (proposedPriceRub !== null && (!/^\d+$/.test(priceValue) || proposedPriceRub > 2147483647))) {
    redirect(`${catalogPath}?result=invalid`);
  }

  const data = {
    registryCode,
    title,
    normalizedTitle,
    courseId,
    proposedPriceRub,
    category: textField(form, 'category', 120) || null,
    description: textField(form, 'description', 4000) || null,
    format: textField(form, 'format', 120) || null,
    duration: textField(form, 'duration', 120) || null,
    enrollmentTerms: textField(form, 'enrollmentTerms', 2000) || null,
  };
  const courses = await prisma.course.findMany({ select: { id: true, title: true } });
  if (courseId !== null && !courses.some((course) => course.id === courseId)) {
    redirect(`${catalogPath}?result=invalid`);
  }
  const matchingCourses = courses.filter((course) => normalizeProgramTitle(course.title) === normalizedTitle);
  if (matchingCourses.length > 0 && !matchingCourses.some((course) => course.id === courseId)) {
    redirect(`${catalogPath}?result=link`);
  }

  try {
    if (id === null) {
      await prisma.educationProgram.create({ data });
    } else {
      await prisma.educationProgram.update({ where: { id }, data });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') redirect(`${catalogPath}?result=duplicate`);
      if (error.code === 'P2003' || error.code === 'P2025') redirect(`${catalogPath}?result=invalid`);
    }
    throw error;
  }
  redirect(`${catalogPath}?result=saved`);
}
