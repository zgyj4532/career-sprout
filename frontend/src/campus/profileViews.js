export const PROFILE_VIEWS = {
  personal: { label: '个人资料', description: '选填基本信息、学校和方便实习的时间（空着也不影响使用）。' },
  experiences: { label: '经历与想法', description: '分开记录想法、正在做的事和已完成的经历。' },
  skills: { label: '会用的工具与技能', description: '记录会用的工具和其他材料；没填写的保持未知。' },
  materials: { label: '上传旧简历', description: '有旧简历就在这里上传整理；如果老师单独发过邀请码，也能顺便加入班级。' },
}

export function parseProfileView(params) {
  const views = params.getAll('view')
  if (views.length === 0) return 'personal'
  return views.length === 1 && views[0] !== 'personal' && Object.hasOwn(PROFILE_VIEWS, views[0]) ? views[0] : null
}

export function profileViewDestination({ pathname, search, hash }, view, { clearPanel = false } = {}) {
  const params = new URLSearchParams(search)
  if (view === 'personal') params.delete('view')
  else params.set('view', view)
  if (clearPanel) params.delete('panel')
  return { pathname, search: params.toString(), hash }
}
