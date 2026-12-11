# QA strategy

The proposed pulse-qa.veonit.com hostname needs approval. Keep pulse.veonit.com reserved for authorized production. Future QA must isolate Worker configuration, database, R2, secrets and access policies. Restrict access to approved internal testers. Use synthetic or explicitly authorized QA data and display the candidate commit/version.

Ankita tests the approved qa candidate, records defects with build ID, reproducible steps and sanitized evidence, then retests fixes promoted from develop. Record acceptance before release authorization. Never expose the unauthenticated synthetic preview as a public QA system. Provisioning and CI/CD remain future work.
