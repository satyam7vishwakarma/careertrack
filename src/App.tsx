import { useEffect, useState } from "react";
import {
  BriefcaseBusiness, Plus, Search, Sun, Moon,
  CalendarDays, MapPin, Building2, Pencil,
  Trash2, X, Download, Send, Clock,
  CheckCircle2, XCircle, ExternalLink,
  TrendingUp, ShieldCheck, FileText
} from "lucide-react";

type Status = "Applied" | "Interview" | "Offer" | "Rejected";

type Application = {
  id:string;
  company:string;
  role:string;
  location:string;
  salary:string;
  type:string;
  status:Status;
  appliedDate:string;
  interviewDate:string;
  jobUrl:string;
  notes:string;
  createdAt:number;
};

const statuses:Status[]=["Applied","Interview","Offer","Rejected"];

function today(){
  const date=new Date();
  return [
    date.getFullYear(),
    String(date.getMonth()+1).padStart(2,"0"),
    String(date.getDate()).padStart(2,"0")
  ].join("-");
}

function fresh():Application{
  return {
    id:crypto.randomUUID(),
    company:"",
    role:"",
    location:"",
    salary:"",
    type:"Full-time",
    status:"Applied",
    appliedDate:today(),
    interviewDate:"",
    jobUrl:"",
    notes:"",
    createdAt:Date.now()
  };
}

function read<T,>(key:string,fallback:T):T{
  try{return JSON.parse(localStorage.getItem(key)||"null")??fallback;}
  catch{return fallback;}
}

function safeUrl(value:string){
  try{
    const url=new URL(value);
    return ["https:","http:"].includes(url.protocol)?url.href:"";
  }catch{return "";}
}

function csvCell(value:unknown){
  let text=String(value??"");
  if(/^[\s]*[=+\-@]/.test(text)||/^[\t\r\n]/.test(text)){
    text="'"+text;
  }
  return '"'+text.replace(/"/g,'""')+'"';
}

export default function App(){
  const [apps,setApps]=useState<Application[]>(()=>read("careertrack-apps",[]));
  const [dark,setDark]=useState(()=>read("careertrack-dark",true));
  const [search,setSearch]=useState("");
  const [filter,setFilter]=useState("All");
  const [sort,setSort]=useState("Newest");
  const [form,setForm]=useState<Application|null>(null);
  const [toast,setToast]=useState("");
  const [storageError,setStorageError]=useState(false);

  useEffect(()=>{
    try{
      localStorage.setItem("careertrack-apps",JSON.stringify(apps));
      setStorageError(false);
    }catch{
      setStorageError(true);
    }
  },[apps]);

  useEffect(()=>{
    try{localStorage.setItem("careertrack-dark",JSON.stringify(dark));}
    catch{}
  },[dark]);

  useEffect(()=>{
    if(!toast)return;
    const timer=setTimeout(()=>setToast(""),2500);
    return ()=>clearTimeout(timer);
  },[toast]);

  const count=(status:Status)=>apps.filter(a=>a.status===status).length;

  const upcoming=apps
    .filter(a=>a.interviewDate>=today()&&a.status==="Interview")
    .sort((a,b)=>a.interviewDate.localeCompare(b.interviewDate));

  const visible=apps.filter(a=>
    (a.company+" "+a.role+" "+a.location).toLowerCase()
      .includes(search.toLowerCase())
    &&(filter==="All"||a.status===filter)
  ).sort((a,b)=>{
    if(sort==="Company")return a.company.localeCompare(b.company);
    if(sort==="Oldest")return a.appliedDate.localeCompare(b.appliedDate)||a.createdAt-b.createdAt;
    return b.appliedDate.localeCompare(a.appliedDate)||b.createdAt-a.createdAt;
  });

  const responseRate=apps.length
    ?Math.round((count("Interview")+count("Offer")+count("Rejected"))/apps.length*100)
    :0;

  function save(e:React.FormEvent){
    e.preventDefault();

    if(!form||!form.company.trim()||!form.role.trim())return;

    if(form.jobUrl.trim()&&!safeUrl(form.jobUrl)){
      setToast("Enter a valid HTTP or HTTPS job URL.");
      return;
    }

    const application={
      ...form,
      company:form.company.trim(),
      role:form.role.trim()
    };

    setApps(old=>old.some(a=>a.id===application.id)
      ?old.map(a=>a.id===application.id?application:a)
      :[application,...old]);

    setForm(null);
    setToast("Application saved successfully");
  }

  function remove(id:string){
    if(!confirm("Delete this application?"))return;
    setApps(old=>old.filter(a=>a.id!==id));
    setToast("Application deleted");
  }

  function exportCSV(){
    const fields:(keyof Application)[]=[
      "company","role","location","salary","type",
      "status","appliedDate","interviewDate","jobUrl","notes"
    ];

    const csv=[
      fields.map(csvCell).join(","),
      ...apps.map(a=>fields.map(key=>csvCell(a[key])).join(","))
    ].join("\r\n");

    const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");
    link.href=url;
    link.download="careertrack-applications.csv";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    setToast("Applications exported");
  }

  const stats=[
    {label:"Total Applications",value:apps.length,icon:BriefcaseBusiness,color:"blue"},
    {label:"Applied",value:count("Applied"),icon:Send,color:"violet"},
    {label:"Interviews",value:count("Interview"),icon:CalendarDays,color:"orange"},
    {label:"Offers",value:count("Offer"),icon:CheckCircle2,color:"green"},
    {label:"Rejected",value:count("Rejected"),icon:XCircle,color:"red"}
  ];

  return(
    <div className={"app "+(dark?"":"light")}>
      <header>
        <div className="brand">
          <div className="logo"><BriefcaseBusiness size={26}/></div>
          <div>Career<span>Track</span><small>YOUR CAREER WORKSPACE</small></div>
        </div>
        <div className="actions">
          <button className="secondary" disabled={!apps.length} onClick={exportCSV}>
            <Download size={17}/> Export CSV
          </button>
          <button className="icon" aria-label="Toggle theme" onClick={()=>setDark(!dark)}>
            {dark?<Sun size={20}/>:<Moon size={20}/>}
          </button>
        </div>
      </header>

      <main>
        <section className="intro">
          <div>
            <p className="eyebrow">BUILD YOUR NEXT OPPORTUNITY</p>
            <h1>Your career. <em>Your progress.</em></h1>
            <p>Manage applications, organize interviews and stay on top of your job search.</p>
          </div>

          <button className="primary" onClick={()=>setForm(fresh())}>
            <Plus size={20}/> Add Application
          </button>
        </section>

        <div className="stats">
          {stats.map(({label,value,icon:Icon,color})=>(
            <article className="stat" key={label}>
              <div className={"stat-icon "+color}><Icon size={23}/></div>
              <p>{label}</p>
              <h2>{value}</h2>
            </article>
          ))}
        </div>

        <div className="insights">
          <section className="panel">
            <h2><TrendingUp size={20}/> Application Overview</h2>
            <div className="row response">
              <span>Applications no longer in Applied stage</span>
              <strong>{responseRate}%</strong>
            </div>
            <div className="track">
              <div style={{width:responseRate+"%"}}/>
            </div>

            {statuses.map(status=>(
              <div className="distribution" key={status}>
                <span><i className={status.toLowerCase()}/>{status}</span>
                <div className="track">
                  <div className={status.toLowerCase()} style={{
                    width:(apps.length?count(status)/apps.length*100:0)+"%"
                  }}/>
                </div>
                <strong>{count(status)}</strong>
              </div>
            ))}
          </section>

          <section className="panel">
            <h2><CalendarDays size={20}/> Upcoming Interviews</h2>
            {upcoming.length?upcoming.slice(0,4).map(a=>(
              <article key={a.id} className="interview">
                <div className="calendar-icon"><CalendarDays size={21}/></div>
                <div>
                  <strong>{a.company}</strong>
                  <p>{a.role}</p>
                  <span>{a.interviewDate}</span>
                </div>
                <button className="icon" aria-label={"Edit "+a.company} onClick={()=>setForm({...a})}>
                  <Pencil size={15}/>
                </button>
              </article>
            )):(
              <div className="empty-small">
                <CalendarDays size={36}/>
                <p>No upcoming interviews scheduled.</p>
              </div>
            )}
          </section>
        </div>

        <section className="panel application-panel">
          <div className="toolbar">
            <div>
              <h2>My Applications</h2>
              <p>{visible.length} applications found</p>
            </div>

            <div className="filters">
              <div className="search">
                <Search size={17}/>
                <input placeholder="Search company or role..." value={search}
                  onChange={e=>setSearch(e.target.value)}/>
              </div>

              <select aria-label="Filter status" value={filter} onChange={e=>setFilter(e.target.value)}>
                <option value="All">All Statuses</option>
                {statuses.map(s=><option key={s}>{s}</option>)}
              </select>

              <select aria-label="Sort applications" value={sort} onChange={e=>setSort(e.target.value)}>
                <option>Newest</option>
                <option>Oldest</option>
                <option>Company</option>
              </select>
            </div>
          </div>

          {storageError&&<p role="alert" className="warning">
            Browser storage is unavailable. Export your applications before closing.
          </p>}

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company / Role</th>
                  <th>Location</th>
                  <th>Applied On</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {visible.map(a=>(
                  <tr key={a.id}>
                    <td>
                      <div className="company">
                        <div className="company-icon"><Building2 size={21}/></div>
                        <div>
                          <strong>{a.company}</strong>
                          <p>{a.role}</p>
                          <small>{a.type}{a.salary?" / "+a.salary:""}</small>
                        </div>
                      </div>
                    </td>

                    <td><span className="location"><MapPin size={14}/>{a.location||"Not specified"}</span></td>
                    <td>{a.appliedDate}</td>
                    <td>
                      <select className={"status-select "+a.status.toLowerCase()}
                        aria-label={"Status for "+a.company}
                        value={a.status}
                        onChange={e=>{
                          const status=e.target.value as Status;
                          setApps(old=>old.map(item=>item.id===a.id?{...item,status}:item));
                        }}>
                        {statuses.map(s=><option key={s}>{s}</option>)}
                      </select>
                    </td>

                    <td>
                      <div className="actions">
                        {safeUrl(a.jobUrl)&&(
                          <a className="icon" aria-label="Open job listing"
                            href={safeUrl(a.jobUrl)} target="_blank" rel="noopener noreferrer">
                            <ExternalLink size={16}/>
                          </a>
                        )}
                        <button className="icon" aria-label="Edit application" onClick={()=>setForm({...a})}>
                          <Pencil size={16}/>
                        </button>
                        <button className="icon danger" aria-label="Delete application" onClick={()=>remove(a.id)}>
                          <Trash2 size={16}/>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!visible.length&&(
            <div className="empty">
              <BriefcaseBusiness size={45}/>
              <h3>{apps.length?"No matching applications":"Start your career journey"}</h3>
              <p>{apps.length?"Try changing your search or filter.":"Add your first job application and track your progress."}</p>
              <button className="primary" onClick={()=>setForm(fresh())}>
                <Plus size={18}/> Add Application
              </button>
            </div>
          )}
        </section>

        <div className="privacy">
          <ShieldCheck size={18}/>
          <span>Your application data stays in this browser. Export a CSV backup whenever needed.</span>
        </div>

        <footer>
          <span>CareerTrack - Take the next step.</span>
          <a href="https://github.com/satyam7vishwakarma" target="_blank" rel="noreferrer">
            Developed by Satyam Vishwakarma
          </a>
        </footer>
      </main>

      {form&&(
        <div className="overlay" onClick={()=>setForm(null)}>
          <form className="dialog" role="dialog" aria-modal="true" aria-label="Application editor"
            onClick={e=>e.stopPropagation()} onSubmit={save}>

            <div className="row">
              <h2>{apps.some(a=>a.id===form.id)?"Edit Application":"New Application"}</h2>
              <button type="button" className="icon" aria-label="Close" onClick={()=>setForm(null)}>
                <X size={21}/>
              </button>
            </div>

            <div className="form-grid">
              <label>Company Name
                <input required autoFocus maxLength={100} placeholder="Company name"
                  value={form.company} onChange={e=>setForm({...form,company:e.target.value})}/>
              </label>

              <label>Job Role
                <input required maxLength={100} placeholder="Web Developer"
                  value={form.role} onChange={e=>setForm({...form,role:e.target.value})}/>
              </label>

              <label>Location
                <input maxLength={100} placeholder="Mumbai / Remote"
                  value={form.location} onChange={e=>setForm({...form,location:e.target.value})}/>
              </label>

              <label>Salary
                <input maxLength={60} placeholder="Optional salary range"
                  value={form.salary} onChange={e=>setForm({...form,salary:e.target.value})}/>
              </label>

              <label>Job Type
                <select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>
                  <option>Full-time</option>
                  <option>Part-time</option>
                  <option>Internship</option>
                  <option>Contract</option>
                  <option>Freelance</option>
                </select>
              </label>

              <label>Status
                <select value={form.status} onChange={e=>setForm({...form,status:e.target.value as Status})}>
                  {statuses.map(s=><option key={s}>{s}</option>)}
                </select>
              </label>

              <label>Application Date
                <input required type="date" value={form.appliedDate}
                  onChange={e=>setForm({...form,appliedDate:e.target.value})}/>
              </label>

              <label>Interview Date
                <input type="date" value={form.interviewDate}
                  onChange={e=>setForm({...form,interviewDate:e.target.value})}/>
              </label>
            </div>

            <label>Job Listing URL
              <input type="url" maxLength={2000} placeholder="https://..."
                value={form.jobUrl} onChange={e=>setForm({...form,jobUrl:e.target.value})}/>
            </label>

            <label>Notes
              <textarea rows={4} maxLength={5000} placeholder="Interview details, follow-up or requirements..."
                value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/>
            </label>

            <button className="primary full"><CheckCircle2 size={18}/> Save Application</button>
          </form>
        </div>
      )}

      {toast&&<div className="toast" role="status">{toast}</div>}
    </div>
  );
}