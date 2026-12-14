import Link from "next/link";
export default function PassportUnavailable(){
  return <main className="login"><section className="panel"><h1>Passport unavailable</h1><p>Check the passport number or return to your project register.</p><Link className="button" href="/passports">Back to passports</Link></section></main>;
}
