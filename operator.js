// MY SPECIAL Recipe 운영자 설정
// 운영자 화면(주소 끝에 #admin)의 "모든 이용자에게 적용하기" 내용으로 이 파일 전체를 덮어쓰면 모든 이용자에게 적용돼요.
// feedback: 앱 개선 의견을 받을 Supabase 정보
//   supabaseUrl     : Project URL (예: https://xxxx.supabase.co)
//   supabaseAnonKey : Publishable 키 (sb_publishable_...) — 공개돼도 괜찮은 키예요.
//                     보안 규칙(supabase/feedback.sql)이 '보내기만 허용, 읽기 금지'로 막아 줘요.
//   Secret 키(sb_secret_...)나 service_role 키는 절대 넣지 마세요.
window.OPERATOR = {
  defaultTpl: "wbrc_2026",
  templates: [],
    feedback: {
    supabaseUrl: "https://trkjzziypgzfdozkfqjj.supabase.co",
    supabaseAnonKey: "sb_publishable_sb_publishable_Gp_lAm8UTjfBB9SXbqLsZA_DFBBLEvI"
  }
