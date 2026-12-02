# Tower investor enquiries schema

`TowerInvestorEnquiry` is an additive, confidential lead table. It stores the submitted investor profile, non-binding participation interest, management status, assignment, next follow-up date, internal notes, and email-delivery audit timestamps.

Indexes support the management queue by status/date, category, country, and follow-up date. There are no public read endpoints and no cascading relations. Migration `20261110120000_add_tower_investor_enquiries` creates one enum, one table, and four indexes; it changes or removes no existing data.
