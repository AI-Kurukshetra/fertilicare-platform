create policy "projects select demo anon"
on public.projects
for select
to anon
using (is_demo);

create policy "updates select demo anon"
on public.project_updates
for select
to anon
using (
  exists (
    select 1
    from public.projects project
    where project.id = project_updates.project_id
      and project.is_demo
  )
);
