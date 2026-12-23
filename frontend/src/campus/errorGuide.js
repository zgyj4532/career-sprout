export const ERROR_GUIDES = {
  VALIDATION_FAILED: {
    message: '还有几处填写内容需要补齐或调整。',
    reassurance: '放心：你刚才填好的文字都在输入框里，没有清空。',
    nextStep: '请对照下面标出的项目修改后，再点一次保存。',
  },
  INVALID_ID: {
    message: '这个页面链接不完整或已过期（不是你填错了内容）。',
    reassurance: '放心：你账号里已保存的简历和档案都没有受影响。',
    nextStep: '请从左侧或下方菜单回到列表页重新点开。',
  },
  TITLE_REQUIRED: {
    message: '名称不能为空，请填写 1 到 40 个字。',
    reassurance: '放心：你原来的记录还在。',
    nextStep: '输入一个简短好记的名字后再点保存。',
  },
  RESUME_NOT_FOUND: {
    message: '没有找到这份简历，可能已经被删除了。',
    reassurance: '放心：你的其他简历和个人档案都完好无损。',
    nextStep: '请切到「已保存版本」重新选一份简历，或新建一份空白简历。',
  },
  INTERVIEW_NOT_FOUND: {
    message: '没有找到这场交流或面试记录，可能已经被删除了。',
    reassurance: '放心：你的个人档案和其他历史记录都完好保留。',
    nextStep: '可以去「历史档案」查看其他记录，或重新开始一次新练习。',
  },
  IMPORT_NOT_FOUND: {
    message: '没有找到这份导入记录，可能已被主动丢弃。',
    reassurance: '放心：已经保存到档案和简历里的内容不会受影响。',
    nextStep: '如需导入新材料，重新选择文件上传即可。',
  },
  NOT_FOUND: {
    message: '没有找到你要打开的内容，可能链接已过期或记录已删除。',
    reassurance: '放心：你已保存的其他资料没有丢失。',
    nextStep: '可以从导航栏返回首页或对应列表重新打开。',
  },
  CAMPUS_DISABLED: {
    message: '这项功能在当前校园版暂未开放。',
    reassurance: '你的档案、简历与面试练习功能均可正常使用。',
    nextStep: '请从导航栏回到「了解自己」「找个方向」「做简历」或「练面试」。',
  },
  DISCOVERY_LIMIT: {
    message: '单次交流回答最多 4000 字（整场累计不超过 40000 字），请稍微缩短后再保存。',
    reassurance: '放心：你刚打的文字完整保留在输入框里，没有被截断。',
    nextStep: '删减一点字数，或直接点击「结束交流，查看总结」。',
  },
  PROFILE_CHANGED: {
    message: '你的个人资料刚在另一个页面更新过了。',
    reassurance: '放心：你当前页面正在写的内容还留在屏幕上。',
    nextStep: '先核对最新资料后再点保存，避免两边改串。',
  },
  PROFILE_CONFLICT: {
    message: '个人资料里有几项和之前存的不一样，系统没有擅自覆盖。',
    reassurance: '放心：两边的内容都还在。',
    nextStep: '请在页面的冲突选项里选一下“保留旧资料”还是“使用新内容”，再点保存。',
  },
  PROFILE_CONFIRMATION_PENDING: {
    message: '刚才那次资料保存还在处理中，不用重复点。',
    reassurance: '放心：整理好的资料还在。',
    nextStep: '稍等几秒后点「恢复资料保存进度」查一下结果即可。',
  },
  CONFIRMATION_PENDING: {
    message: '资料正在保存中，不用重复提交。',
    reassurance: '放心：你确认过的内容没有丢。',
    nextStep: '请稍候片刻，点击恢复进度按钮查看是否已存好。',
  },
  CONFIRMATION_FROZEN: {
    message: '刚才那份资料摘要已经开始写入，中途不能临时换内容。',
    reassurance: '放心：已经确认的内容正在安全写入。',
    nextStep: '请先点「继续保存已确认资料」走完这一步，之后随时可以去「了解自己」里再改。',
  },
  PROFILE_CAPACITY: {
    message: '个人资料条目数已达上限（如经历最多 30 条、兴趣最多 20 项）。',
    reassurance: '放心：已有资料和当前确认内容都没有被截断。',
    nextStep: '可以先移除几条不重要的项目，或去「了解自己」清理旧条目后再保存。',
  },
  GENERATION_PENDING: {
    message: 'AI 正在帮你生成下一问或总结，不用重复提交回答。',
    reassurance: '放心：你刚才提交的回答已经存好了。',
    nextStep: '等几秒后点「恢复服务器进度」即可看到新内容。',
  },
  GENERATION_FAILED: {
    message: '这次 AI 生成没有顺利完成。',
    reassurance: '放心：你前面答过的文字全都已经安全保存了。',
    nextStep: '直接点重试按钮再生成一次就行，不用重答。',
  },
  DISCOVERY_GENERATION_FAILED: {
    message: 'AI 暂时没能接上下一问。',
    reassurance: '放心：你刚才聊的内容已经存好了，一个字没丢。',
    nextStep: '点重试继续聊，或者直接点「结束交流，查看总结」。',
  },
  DISCOVERY_REPEATED_QUESTION: {
    message: 'AI 刚才差点问了重复的问题，系统已自动拦住。',
    reassurance: '放心：你已保存的回答都在。',
    nextStep: '点一下继续或重试，让它换个新问题，也可以随时结束看总结。',
  },
  DISCOVERY_UNGROUNDED: {
    message: 'AI 刚才生成的总结里有没说清的细节，为防止瞎编已被系统拦下。',
    reassurance: '放心：你的全部聊天记录都完好保存着。',
    nextStep: '请点重试重新生成一次总结即可。',
  },
  DISCOVERY_NOT_READY: {
    message: '这场交流还没有结束，暂时不能保存提取资料。',
    reassurance: '你的聊天记录都在。',
    nextStep: '请先点「结束交流，查看总结」，看完摘要后再点保存。',
  },
  JOB_CHANGED: {
    message: '这个岗位刚在另一个页面被修改过了，系统暂停保存以防覆盖。',
    reassurance: '放心：你现在页面里改的文字还留着。',
    nextStep: '请先复制你刚改的内容，重新打开该岗位核对最新版后再保存。',
  },
  REVISION_CONFLICT: {
    message: '你在另一个窗口或标签页已经改过这份简历了，为防止把两边写串，本次暂停保存。',
    reassurance: '放心：你当前屏幕里刚打的字都还在框里，没有丢失！',
    nextStep: '请先全选复制你当前框里刚写的文字，然后刷新页面加载最新版，再粘贴回来保存。',
  },
  SOURCE_CHANGED: {
    message: '你选的那份简历刚刚更新过版本了。',
    reassurance: '放心：你的练习设置和刚改的简历都在。',
    nextStep: '请在下拉框里重新确认一下要用的最新简历，再点开始。',
  },
  OPERATION_PENDING: {
    message: '刚才那一下保存还在处理中，不用连着点。',
    reassurance: '放心：你写的内容都在，不会重复创建两份。',
    nextStep: '请点页面上的「检查保存结果并继续」确认是否已存上。',
  },
  SAVE_PENDING: {
    message: '刚才的保存还在路上，系统正在防止重复新建。',
    reassurance: '放心：输入框里的字都在。',
    nextStep: '稍等两秒，点「检查保存结果并继续」核对一下就好。',
  },
  SAVE_UNKNOWN: {
    message: '刚才网络抖了一下，暂时不确定那一下存成功了没有。',
    reassurance: '先别慌也别刷新：你写的字全都在页面里保留着！',
    nextStep: '请点页面上的「检查保存结果并继续」，系统会帮你查清楚并接上。',
  },
  OPERATION_CONFLICT: {
    message: '这次保存请求和上一条未确认的操作冲突了。',
    reassurance: '放心：你当前框里的编辑内容完好保留。',
    nextStep: '请先点「检查保存结果并继续」把上一次结果对清，再保存新修改。',
  },
  SAVE_NOT_FOUND: {
    message: '刚才那一下还没存到服务器上。',
    reassurance: '放心：你写的文字还留在当前页面里。',
    nextStep: '再点一次保存按钮就能继续存上了。',
  },
  SAVE_CANCELLED: {
    message: '这份内容在保存完成前已被删除，本次保存已取消。',
    reassurance: '你屏幕上的文字还在。',
    nextStep: '如果想保留这段文字，请先复制下来，再新建一份简历粘贴保存。',
  },
  MATERIAL_DELETED: {
    message: '这份材料刚刚已经在别处被删除了，系统不会自动把它复活。',
    reassurance: '你当前输入框里的文字还留着。',
    nextStep: '如果还要留着这段文字，请先复制下来，新建一份再保存。',
  },
  RESUME_DELETED: {
    message: '目标简历已经被删除了，不会在重试时偷偷重建。',
    reassurance: '你当前页面上的文字还在。',
    nextStep: '请复制你要留的文字，或改选「单独存成一份新简历」。',
  },
  RESUME_DELETING: {
    message: '这份简历正在删除中，不能再往上面挂新内容。',
    reassurance: '其他简历不受影响。',
    nextStep: '请换选另一份简历，或新建一份空白简历。',
  },
  IMPORT_RESUME_REQUIRED: {
    message: '还没选这份导入材料要放到哪里。',
    reassurance: '放心：导入结果还在，不会擅自覆盖你原来的旧简历。',
    nextStep: '请在下拉框里选「单独存成一份新简历」或选一份要补充的旧简历，再点确认。',
  },
  RESUME_UNAVAILABLE: {
    message: '刚才选中的那份旧简历已经找不到了（可能刚被删掉）。',
    reassurance: '放心：这次导入识别出来的内容都还在。',
    nextStep: '请在下拉框改选「单独存成一份新简历」或其他简历后再保存。',
  },
  CONFIRM_CONFLICT: {
    message: '导入保存期间你账号里的简历或资料刚发生了变化。',
    reassurance: '放心：识别出来的整理结果和原件都保留着，没有覆盖旧数据。',
    nextStep: '请重新核对一下存放目标（如选「单独存成一份新简历」），再点一次确认即可。',
  },
  RESTORE_CONFLICT: {
    message: '导入之后你又手工改过档案或简历，系统为保护你的手改内容拒绝了回退。',
    reassurance: '放心：你手工修改后的最新内容完好无损。',
    nextStep: '无需恢复旧版，直接去「做简历」或「了解自己」按需微调即可。',
  },
  IMPORT_TYPE: {
    message: '这个文件格式暂时读不了：目前支持 PDF（含扫描版）、新版 Word(.docx) 和常见图片(PNG/JPG)。',
    reassurance: '放心：你账号里原有的档案和简历没有受任何影响。',
    nextStep: '如果是老版 .doc 或 WPS 文件，请在软件里点「另存为 PDF」再传；手机上的材料直接截图上传最快！',
  },
  FILE_TOO_LARGE: {
    message: '这个文件超过了 10MB 大小上限。',
    reassurance: '原有资料未受影响。',
    nextStep: '请把文档另存为压缩版 PDF，或只截取关键几页后再上传。',
  },
  IMPORT_TOO_LARGE: {
    message: '这组岗位截图加起来超过了 10MB（最多 5 张）。',
    reassurance: '已填的其他信息未受影响。',
    nextStep: '请删掉多余的长图或裁剪掉无关边角后再上传。',
  },
  IMPORT_EMPTY: {
    message: '还没有选入任何岗位截图。',
    reassurance: '当前页面状态完好。',
    nextStep: '请先点上传框选择 1 到 5 张招聘截图。',
  },
  SCANNED_PAGE_LIMIT: {
    message: '这份 PDF 里需要图片识别的扫描页超过了 5 页上限。',
    reassurance: '原有档案与简历不受影响。',
    nextStep: '简历一般 1 到 2 页就够啦，请把 PDF 节选出简历那几页后再重新上传。',
  },
  PAGE_LIMIT: {
    message: '这份 PDF 总页数超过了 30 页上限（像是一整本作品集或教材）。',
    reassurance: '原有档案与简历不受影响。',
    nextStep: '请只导出其中属于简历的 1 到 3 页 PDF 再上传。',
  },
  NO_TEXT_LAYER: {
    message: '没能从这份文件里认出清晰的文字（可能是空白页或图片太糊）。',
    reassurance: '原件仍保留着，旧档案也没被改动。',
    nextStep: '请换一张字迹清晰的截图或文字版 PDF 重新试试。',
  },
  TEXT_TOO_LONG: {
    message: '文件里提取出的文字超过了 2 万字上限，不像普通简历篇幅。',
    reassurance: '已有资料完好无损。',
    nextStep: '请删掉无关附录长文，只保留简历页再上传。',
  },
  GLOBAL_FULL: {
    message: '服务器临时导入暂存区刚好满了。',
    reassurance: '你已保存的简历和档案都在。',
    nextStep: '可以先在下方「找回导入记录」里丢弃不用的旧草稿，或等一两分钟再传。',
  },
  USER_DRAFT_LIMIT: {
    message: '你还有多份没点确认的导入草稿占着暂存位（最多 10 份）。',
    reassurance: '已保存的正式简历不会受影响。',
    nextStep: '请展开下方「找回导入记录」，把不用的旧导入点「丢弃」清出空位即可。',
  },
  USER_BYTE_LIMIT: {
    message: '你暂存的未清理导入原件累计体积已达个人上限。',
    reassurance: '已保存的正式简历不会受影响。',
    nextStep: '请在下方「找回导入记录」里丢弃几份已经用完的导入原件再传。',
  },
  IMPORT_BUSY: {
    message: '系统正在处理另一份文档解析，原件已经帮你收好了。',
    reassurance: '不用重新选文件上传！',
    nextStep: '等几秒钟，直接点「继续读取」就能接着识别。',
  },
  IMPORT_PROCESSING: {
    message: '这组截图正在识别中，原图已经收好。',
    reassurance: '不用重复上传。',
    nextStep: '稍等片刻刷新或查看识别结果即可。',
  },
  IMPORT_SAVE_BUSY: {
    message: '你有另一份导入材料正在保存中。',
    reassurance: '当前整理结果完好保留。',
    nextStep: '等几秒钟上一份存完后，再点确认即可。',
  },
  OCR_UNAVAILABLE: {
    message: '图片文字识别服务暂时没准备好。',
    reassurance: '放心：你传的原件已经收好保存在导入记录里了。',
    nextStep: '不用重新上传文件，稍后从下方导入记录点「继续读取」，或先直接打字填写。',
  },
  OCR_TIMEOUT: {
    message: '图片识别等待超时了。',
    reassurance: '放心：原件和前面已经识别完的页面都存好了！',
    nextStep: '直接点「继续读取」，系统会只从剩下的页面接着认，不用重传。',
  },
  OCR_FAILED: {
    message: '这一页图片文字识别暂时没成功。',
    reassurance: '放心：原件已经存好，没有丢。',
    nextStep: '点一下「继续读取」重试，或者换一张更清楚的图。',
  },
  PDF_RENDER_TIMEOUT: {
    message: '扫描版 PDF 页面转换超时了。',
    reassurance: '原件已经安全收好。',
    nextStep: '稍等几秒点「继续读取」重试即可，不用重新传文件。',
  },
  PDF_RENDER_FAILED: {
    message: '扫描版 PDF 页面转换没有完成。',
    reassurance: '原件仍保留着。',
    nextStep: '可以点「继续读取」重试，或直接把简历截图成 PNG/JPG 图片上传。',
  },
  ASR_SILENCE: {
    message: '没有检测到足够的语音，请靠近麦克风重新录音，或改用文字。',
    reassurance: '放心：输入框里之前写好的字都还在。',
    nextStep: '检查一下麦克风有没有静音，离近一点重录，或者直接打字回答。',
  },
  ASR_EMPTY_AUDIO: {
    message: '录音为空，请重新录音，或改用文字。',
    reassurance: '输入框里已有的文字不会受影响。',
    nextStep: '点「开始录音」说完一整句再点结束，或者直接打字。',
  },
  ASR_EMPTY: {
    message: '转写服务未识别到文字，请重新录音，或手动输入回答。',
    reassurance: '之前已经打好的字还在框里。',
    nextStep: '可以在安静一点的环境重录一段，或直接在文本框打字。',
  },
  ASR_TOO_LONG: {
    message: '录音超过三分钟或解码上限，请缩短后重新录音，或改用文字。',
    reassurance: '已写好的回答文字还在。',
    nextStep: '建议每段控制在 1 到 2 分钟内，分两次录完会自动拼到同一个框里。',
  },
  ASR_TOO_LARGE: {
    message: '录音文件过大，请缩短后重新录音，或改用文字。',
    reassurance: '已写好的回答文字还在。',
    nextStep: '录短一点（1 分钟左右）再试，或直接打字输入。',
  },
  ASR_INVALID_AUDIO: {
    message: '录音格式无效，请重新录音，或改用文字。',
    reassurance: '输入框里的文字完好保留。',
    nextStep: '建议使用 Chrome / Edge 浏览器重新录音，或直接打字输入。',
  },
  ASR_CONVERT: {
    message: '录音格式转换未完成，请重新录音，或改用文字。',
    reassurance: '输入框里的文字完好保留。',
    nextStep: '再试一次录音，或者直接在下方输入框打字。',
  },
  ASR_BUSY: {
    message: '语音服务正在处理另一段录音，请稍后重试转写；你的录音与文字仍保留。',
    reassurance: '已输入的文字完好无损。',
    nextStep: '等几秒钟再试一次，或者直接打字继续。',
  },
  ASR_UPSTREAM: {
    message: '语音服务暂未返回可用结果，请稍后重试转写，或改用文字。',
    reassurance: '你之前输入的文字都还在。',
    nextStep: '稍等几秒重试，或直接在回答框里打字保存。',
  },
  PDF_BUSY: {
    message: '服务器正在生成另一份 PDF，请稍后重试下载；已保存的简历不会丢失。',
    reassurance: '你的简历已经安安全全存在服务器上了。',
    nextStep: '等 5 到 10 秒钟再点一次下载 PDF 即可。',
  },
  RESUME_TOO_LONG: {
    message: '简历超过一页半 A4 的可打印篇幅，请精简后保存并重新导出；内容未被截断。',
    reassurance: '放心：系统没有删你的任何字，原简历完整保留。',
    nextStep: '可以在编辑器里用 AI「项目栏精简」或删掉次要句子，点保存后再下载 PDF。',
  },
  PDF_COMPRESSION_UNAVAILABLE: {
    message: 'AI 自动缩页暂时不可用，原文未更改；请重试或手动精简。',
    reassurance: '你的原简历一字未动。',
    nextStep: '回到编辑区手动删减几行次要描述，保存后再点下载 PDF。',
  },
  PDF_COMPRESSION_UNGROUNDED: {
    message: 'AI 缩页草稿没通过真实性核验（防止漏掉关键标题），原文未更改；请手动精简后重试。',
    reassurance: '你的原简历完好无损。',
    nextStep: '手动删减一点篇幅保存后，再点下载 PDF 最稳妥。',
  },
  PDF_COMPRESSION_TIMEOUT: {
    message: 'AI 自动缩页等待超时了，原文未更改；请稍后重试。',
    reassurance: '你的原简历完好无损。',
    nextStep: '稍后重试一次下载，或手动删短几行后再导出。',
  },
  PDF_COMPRESSION_UNSPLITTABLE: {
    message: '简历是一整大段长文，没法安全按段落缩页，原文未更改；请手动分段精简。',
    reassurance: '你的原简历完好无损。',
    nextStep: '把大段文字按经历分成几段小点、精简几句后保存再导出。',
  },
  EXPORT_BUSY: {
    message: '已有批量导出正在进行，请稍后重试下载。',
    reassurance: '候选材料与授权状态均不受影响。',
    nextStep: '等待几秒钟后再点击批量导出。',
  },
  AI_KEY_MISSING: {
    message: '当前环境的 AI 服务还没配置好密钥，本次没能生成建议。',
    reassurance: '放心：你写好的所有文字都完好保留在原处。',
    nextStep: '你仍然可以正常手动编辑、保存档案与简历；AI 功能需管理员配置密钥后可用。',
  },
  AI_UNAVAILABLE: {
    message: 'AI 助手暂时连不上或响应忙。',
    reassurance: '放心：你刚才写的内容一个字都没丢。',
    nextStep: '可以先点保存把写好的存下来，过一会儿再试 AI 润色。',
  },
  AI_UNGROUNDED: {
    message: 'AI 刚才改写时不小心添油加醋（比如加了原文没有的数字或夸大了职责），已被系统自动拦住！',
    reassurance: '放心：你的真实原文一点没被改动。',
    nextStep: '直接再点一次润色按钮重试，或者在原文里补充真实数字后再润色。',
  },
  INTERVIEW_GENERATION_FAILED: {
    message: 'AI 刚才没能顺利出好下一道面试题。',
    reassurance: '放心：你当前回答框里的字完整保留着！',
    nextStep: '再点一次「保存并下一题」重试即可。',
  },
  INTERVIEW_CONTEXT_TOO_LONG: {
    message: '带入面试的简历和岗位文字加起来太长了，超出了单场面试读取上限。',
    reassurance: '你的原简历和岗位内容都没有被修改。',
    nextStep: '挑一份精简版简历，或者不选长简历、只贴几句核心经历就能马上开练。',
  },
  INTERVIEW_CLOSED: {
    message: '这场面试练习已经结束了，不能再继续往里提交回答。',
    reassurance: '之前的回答和报告都保存在历史档案里。',
    nextStep: '可以直接查看本场反馈报告，或回「练面试」新开一场。',
  },
  INTERVIEW_LIMIT: {
    message: '这场面试的所有题目都已经答完存好了。',
    reassurance: '你的回答全部都在。',
    nextStep: '请直接点击查看反馈报告。',
  },
  INTERVIEW_CHANGED: {
    message: '这场练习的进度刚在另一处更新过了。',
    reassurance: '已保存的回答不会丢失。',
    nextStep: '请点「恢复服务器进度」同步最新题目。',
  },
  ANSWER_ALREADY_SUBMITTED: {
    message: '这道题刚才已经保存成功啦，不用重复提交。',
    reassurance: '你的回答已经稳稳存好了。',
    nextStep: '刷新或点恢复进度就能直接进下一题。',
  },
  TEACHER_REQUIRED: {
    message: '这个页面仅供学校授权的指导老师访问，学生账号进不去哦。',
    reassurance: '你的学生账号和个人材料完全正常。',
    nextStep: '请回到学生首页；如果你本身是老师，请确认已验证主邮箱并由管理员开通教师权限。',
  },
  JOB_OWNER_REQUIRED: {
    message: '这个岗位是别人发布的公开岗位，只有发布者本人能修改。',
    reassurance: '你仍然可以直接拿这个岗位来测匹配度、做简历和练面试！',
    nextStep: '点下方的「使用此岗位做简历」或「使用此岗位练面试」即可。',
  },
  DATABASE_UNAVAILABLE: {
    message: '资料库连接暂时有点忙或正在重启。',
    reassurance: '先别关页面：你当前屏幕输入框里的文字都还留着！',
    nextStep: '等十几秒后再点一次重试；若一直连不上，请把下方求助编号发给维护同学。',
  },
  RATE_LIMITED: {
    message: '你点得太快啦，系统暂时歇口气保护中。',
    reassurance: '放心：你刚写的内容都在页面上。',
    nextStep: '稍微等 1 分钟后再点重试就好。',
  },
  REQUEST_TIMEOUT: {
    message: '等待服务器回应超时了（可能是网络卡了，或者 AI 思考太久）。',
    reassurance: '千万别慌：你输入框里的字全都还在，没有清空！',
    nextStep: '如果是保存超时，请先点页面上的「检查保存结果」确认有没有存上；其他操作可直接点重试。',
  },
  NETWORK_ERROR: {
    message: '没能连上服务器，可能是网络断了或本地服务还没开。',
    reassurance: '先别刷新也别关网页：你刚写的字还在当前页面里！',
    nextStep: '检查网络恢复后，再点重试或保存即可。',
  },
  INVALID_RESPONSE: {
    message: '服务器返回的数据格式有点异常，这次没读出来。',
    reassurance: '你页面上已填的内容还在。',
    nextStep: '点一次「重试」通常就能恢复。',
  },
}

export function describeErrorGuide(error) {
  if (!error) return null
  if (error.requireApiKey) {
    return {
      message: 'AI 服务尚不可用，本次未生成结果。你的输入仍然保留。',
      reassurance: '放心：你写好的文字都在输入框里，一个字没丢。',
      nextStep: '你可以先直接手动编辑和保存，稍后再试 AI 功能。',
    }
  }
  const code = typeof error.code === 'string' ? error.code : ''
  if (code && Object.hasOwn(ERROR_GUIDES, code)) {
    return ERROR_GUIDES[code]
  }
  const status = Number(error.status) || 0
  if (status === 401) {
    return {
      message: '登录状态已过期或尚未登录。',
      reassurance: '如果你当前页面有刚写的字，请先全选复制保存好。',
      nextStep: '重新登录后就可以继续操作了。',
    }
  }
  if (status === 403) {
    return {
      message: '当前账号没有执行这项操作的权限。',
      reassurance: '你自己的档案和简历不受影响。',
      nextStep: '请检查是否误入了教师专属页面，或切换对应账号。',
    }
  }
  if (status === 404) {
    return ERROR_GUIDES.NOT_FOUND
  }
  if (status === 409) {
    return {
      message: '页面内容刚在其他地方更新过，系统暂停操作以防覆盖。',
      reassurance: '放心：你当前屏幕里的编辑还留着。',
      nextStep: '请先复制要保留的文字，刷新核对最新版后再试。',
    }
  }
  if (status === 413) {
    return ERROR_GUIDES.FILE_TOO_LARGE
  }
  if (status === 429) {
    return ERROR_GUIDES.RATE_LIMITED
  }
  return {
    message: '操作暂时没完成，请稍后重试。',
    reassurance: '放心：你刚才填写的内容还留在页面上，没有被清空。',
    nextStep: '可以点重试再试一次；如果多次出现，点下方复制求助编号发给维护人员即可。',
  }
}
