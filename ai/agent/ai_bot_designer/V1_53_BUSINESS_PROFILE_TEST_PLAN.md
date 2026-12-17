# DNK MVP 1.53 Business Profile Manual Test Plan

Recommended commit message:

```text
DNK MVP 1.53: add business profile and diagnostic foundation
```

## Manual Flow

1. Register or login as a normal user.
2. Open `/lk`.
3. Verify the card `Настройте профиль бизнеса`.
4. Start diagnostic.
5. Complete 3-4 questions.
6. Close or reload browser.
7. Return to `/lk` or `/onboarding/business`.
8. Verify saved progress and answers are resumed.
9. Complete diagnostic.
10. Open `/lk/business`.
11. Verify profile summary.
12. Verify maturity labels are human-readable.
13. Click `Обновить ответы`, edit answers, complete again.
14. Verify profile summary and derived state update.
15. Open `/catalog` and a course page.
16. Verify LMS still works.
17. Login as admin.
18. Open `/admin/business`.
19. Inspect user's business profile and diagnostic.

## Mobile Test

Use 375px width or a real phone.

Check:

- no horizontal scroll;
- tap targets are usable;
- progress is readable;
- multi-select works;
- sticky controls do not cover content.

## Privacy

The diagnostic must not ask for passport data, payment details, bank credentials, 1C/CRM credentials, API tokens, employee personal data, client personal data or financial statements.

