-- One-time seed: creates a demo company on the Bee plan and links your
-- test user (pheemphat.ti@gmail.com) to it as owner, so the dashboard has
-- something real to render. Safe to delete after running once — this file
-- isn't imported by the app.

with new_company as (
  insert into public.companies (name, plan_id)
  values ('Siam Roastery Co.', 'bee')
  returning id
)
insert into public.user_company_roles (user_id, company_id, role_id)
select u.id, nc.id, 'owner'
from auth.users u, new_company nc
where u.email = 'pheemphat.ti@gmail.com';
