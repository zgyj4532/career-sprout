import { Link } from 'react-router-dom'
export default function ClosedPage() {
  return <section className="campus-form"><h1>没找到这个页面</h1><p>可能链接输错了或已过期。放心，你已保存的简历、岗位和练习记录都在。</p><Link className="button primary" to="/">回到首页继续</Link></section>
}
