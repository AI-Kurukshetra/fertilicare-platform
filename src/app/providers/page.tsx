                                                                                                                         
  import { WorkspaceShell } from "@/components/workspace-shell";                                                           
  import pageStyles from "@/components/workspace-page.module.css";                                                         
  import { createProviderAction } from "./actions";                                                                        
  import { getWorkspaceContext } from "@/lib/mvp/workspace";                                                               
  import { fetchProviders, ProviderRow } from "@/lib/supabase/queries";                                                    
                                                                                                                           
  export default async function ProvidersPage() {                                                                          
    const context = await getWorkspaceContext({ requireUser: true });                                                      
    const organization = context.organization;                                                                             
    const providers = await fetchProviders(context.db, organization?.id);                                                  
                                                                                                                           
    return (                                                                                                               
      <WorkspaceShell                                                                                                      
        currentPath="/providers"                                                                                           
        title="Providers"                                                                                                  
        description="Simple provider directory list built on shared Supabase helpers."                                     
        userLabel={context.profile?.fullName || context.user?.email || context.user?.id || "Unknown"}                      
        organizationLabel={context.organization?.name || "No active organization"}                                         
        roleLabel={context.membership?.role || "Authenticated"}                                                            
      >                                                                                                                    
        <div className={pageStyles.stack}>                                                                                 
          <section className={pageStyles.panel}>                                                                           
            <div className={pageStyles.panelHeader}>                                                                       
              <h3>Provider directory</h3>                                                                                  
              <p>Fetched with <code>fetchProviders</code> and rendered in a basic list.</p>                                
            </div>                                                                                                         
                                                                                                                           
            {providers.length ? (                                                                                          
              <ul className={pageStyles.list}>                                                                             
                {providers.map((provider: ProviderRow) => (                                                                
                  <li key={provider.id} className={pageStyles.listItem}>                                                   
                    <p className={pageStyles.listTitle}>{provider.name}</p>                                                
                    <p className={pageStyles.listMeta}>{provider.specialty || provider.provider_type}</p>                  
                    <div className={pageStyles.pillRow}>                                                                   
                      <span className={pageStyles.pill}>{provider.city || "City TBD"}</span>                               
                      <span className={pageStyles.pill}>{formatRating(provider.rating)}</span>                             
                    </div>                                                                                                 
                  </li>                                                                                                    
                ))}                                                                                                        
              </ul>                                                                                                        
            ) : (                                                                                                          
              <p className={pageStyles.empty}>No providers are listed yet.</p>                                             
            )}                                                                                                             
          </section>                                                                                                       
                                                                                                                           
          <section className={pageStyles.panel}>                                                                           
            <div className={pageStyles.panelHeader}>                                                                       
              <h3>Add provider</h3>                                                                                        
              <p>Server Action insert into `providers`.</p>                                                                
            </div>                                                                                                         
                                                                                                                           
            <form action={createProviderAction} className={pageStyles.form}>                                               
              <div className={pageStyles.field}>                                                                           
                <label htmlFor="name">Name</label>                                                                         
                <input id="name" name="name" className={pageStyles.input} required />                                      
              </div>                                                                                                       
                                                                                                                           
              <div className={pageStyles.fieldGrid}>                                                                       
                <div className={pageStyles.field}>                                                                         
                  <label htmlFor="provider_type">Type</label>                                                              
                  <input id="provider_type" name="provider_type" className={pageStyles.input} placeholder="Clinic"         
  required />                                                                                                              
                </div>                                                                                                     
                <div className={pageStyles.field}>                                                                         
                  <label htmlFor="specialty">Specialty</label>                                                             
                  <input id="specialty" name="specialty" className={pageStyles.input} placeholder="Primary care" />        
                </div>                                                                                                     
              </div>                                                                                                       
                                                                                                                           
              <div className={pageStyles.fieldGrid}>                                                                       
                <div className={pageStyles.field}>                                                                         
                  <label htmlFor="city">City</label>                                                                       
                  <input id="city" name="city" className={pageStyles.input} placeholder="Portland" />                      
                </div>                                                                                                     
                <div className={pageStyles.field}>                                                                         
                  <label htmlFor="state">State</label>                                                                     
                  <input id="state" name="state" className={pageStyles.input} placeholder="Oregon" />                      
                </div>                                                                                                     
              </div>                                                                                                       
                                                                                                                           
              <div className={pageStyles.fieldGrid}>
                <div className={pageStyles.field}>                                                                         
                  <label htmlFor="email">Email</label>                                                                     
                  <input id="email" name="email" type="email" className={pageStyles.input}                                 
  placeholder="provider@example.com" />                                                                                    
                </div>                                                                                                     
                <div className={pageStyles.field}>                                                                         
                  <label htmlFor="phone">Phone</label>                                                                     
                  <input id="phone" name="phone" className={pageStyles.input} placeholder="+1 (555) 123-4567" />           
                </div>                                                                                                     
              </div>                                                                                                       
                                                                                                                           
              <div className={pageStyles.field} style={{ display: organization ? undefined : "none" }}>                    
                <label>                                                                                                    
                  <input type="checkbox" name="accepting_new_patients" defaultChecked /> Accepting new patients            
                </label>                                                                                                   
              </div>                                                                                                       
                                                                                                                           
              <button type="submit" className={pageStyles.button} disabled={!organization}>                                
                Add provider                                                                                               
              </button>                                                                                                    
            </form>                                                                                                        
          </section>                                                                                                       
        </div>                                                                                                             
      </WorkspaceShell>                                                                                                    
    );                                                                                                                     
  }                                                                                                                        
                                                                                                                           
  function formatRating(value: number | null) {                                                                            
    if (value === null) {                                                                                                  
      return "Rating pending";                                                                                             
    }                                                                                                                      
                                                                                                                           
    return `Rating ${value.toFixed(1)}`};   