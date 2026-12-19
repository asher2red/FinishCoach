/**
 * Privacy policy shown at /privacy (also the public URL for store listings once the web build is hosted).
 */
export const privacyPolicy = {
  effectiveDate: "2026-12-20",
  contact: "asher2red@gmail.com",
};

type Section = { heading: string; body: string[] };
type Policy = { title: string; effective: string; sections: Section[] };

export function privacyText(locale: string): Policy {
  const { effectiveDate, contact } = privacyPolicy;
  if (locale.startsWith("ko"))
    return {
      title: "개인정보처리방침",
      effective: `시행일: ${effectiveDate}`,
      sections: [
        {
          heading: "1. 개요",
          body: [
            `Finish Coach(이하 "앱")는 Finish Coach 개발자(이하 "운영자")가 제공합니다. 앱은 로그인 없이 게스트 모드로 사용할 수 있으며, 이 경우 루틴·기록·프로젝트는 기기 안에만 저장되고 운영자에게 전송되지 않습니다.`,
          ],
        },
        {
          heading: "2. 처리하는 개인정보와 목적",
          body: [
            "Google 또는 Apple 계정 로그인(선택): 이메일 주소, 계정 식별자, 이름·프로필 사진(제공되는 경우). Apple로 로그인하면서 이메일 가리기를 선택하면 Apple이 만든 전달용 주소만 받습니다. 목적: 계정 식별과 여러 기기 간 데이터 동기화.",
            "동기화 데이터(로그인 시): 사용자가 입력한 루틴, 일정, 완료 기록, 메모, 프로젝트와 마일스톤. 목적: 같은 계정으로 로그인한 기기 간 동기화와 백업.",
            "구매 정보(유료 기능 구매 시): 익명 구매자 식별자, 구매 상품·일시·상태. 목적: 구매 확인과 복원. 결제 수단 정보는 Apple·Google이 처리하며 운영자는 받지 않습니다.",
            "알림 설정, 테마, 언어 같은 앱 설정은 기기에만 저장합니다. 앱은 광고, 위치 정보, 연락처, 행동 분석 도구를 사용하지 않습니다.",
          ],
        },
        {
          heading: "3. 처리 위탁과 국외 이전",
          body: [
            "Supabase Inc.: 계정 인증과 동기화 데이터 저장. 로그인 시 및 동기화할 때마다 인터넷을 통해 Supabase가 운영하는 해외 클라우드 서버로 전송될 수 있습니다.",
            "Google LLC, Apple Inc.: Google 로그인과 Apple로 로그인 인증.",
            "RevenueCat Inc., Apple Inc., Google LLC: 인앱 구매 처리와 확인.",
            "운영자는 위 목적 외에 개인정보를 제3자에게 제공하거나 판매하지 않습니다. 국외 이전을 원하지 않으면 로그인하지 않고 게스트 모드로 사용할 수 있으며, 이 경우 동기화 기능을 이용할 수 없습니다.",
          ],
        },
        {
          heading: "4. 보유 기간과 파기",
          body: [
            "계정과 동기화 데이터는 회원이 계정을 삭제할 때까지 보관합니다. 앱의 설정 > 내 계정 > 계정 삭제를 누르면 서버의 계정과 동기화 데이터가 즉시 영구 삭제되고, 이 기기에 저장된 해당 계정 데이터도 지워집니다.",
            "구매 기록은 Apple·Google·RevenueCat의 정책과 관련 법령에 따른 기간 동안 해당 회사가 보관할 수 있습니다. 게스트 데이터는 앱을 삭제하면 기기에서 함께 삭제됩니다.",
          ],
        },
        {
          heading: "5. 이용자의 권리",
          body: [
            "이용자는 언제든지 앱에서 자신의 데이터를 조회·수정·삭제할 수 있고, 계정 삭제로 처리 정지를 요청할 수 있습니다. 그 밖의 요청은 아래 연락처로 보내 주세요.",
            "만 14세 미만 아동은 보호자의 동의 없이 계정을 만들지 마세요.",
          ],
        },
        {
          heading: "6. 안전성 확보 조치",
          body: [
            "서버와의 통신은 HTTPS로 암호화하며, 서버의 각 계정 데이터는 행 수준 보안(RLS)으로 본인만 읽고 쓸 수 있습니다.",
          ],
        },
        {
          heading: "7. 문의와 변경",
          body: [
            `개인정보 보호책임자: 개인정보 보호 담당자 · ${contact}`,
            "이 방침이 바뀌면 시행일과 함께 앱 안에서 알립니다.",
          ],
        },
      ],
    };
  return {
    title: "Privacy Policy",
    effective: `Effective: ${effectiveDate}`,
    sections: [
      {
        heading: "1. Overview",
        body: [
          `Finish Coach (the "app") is provided by the Finish Coach developer ("we"). You can use the app in guest mode without signing in; your routines, records and projects then stay on your device and are never sent to us.`,
        ],
      },
      {
        heading: "2. What we process and why",
        body: [
          "Google or Apple sign-in (optional): email address, account identifier, and name and profile photo if provided. If you choose Hide My Email with Sign in with Apple, we only receive Apple's relay address. Used to identify your account and sync data across devices.",
          "Synced data (when signed in): the routines, schedules, completion records, notes, projects and milestones you enter, to sync and back them up across devices signed in to your account.",
          "Purchases (if you buy a paid feature): an anonymous purchaser ID and the product, date and status of purchases, to verify and restore them. Apple and Google handle payment details; we never receive them.",
          "Settings such as notifications, theme and language stay on your device. The app has no ads, location, contacts or behavioral analytics.",
        ],
      },
      {
        heading: "3. Service providers and international transfer",
        body: [
          "Supabase Inc. stores account authentication and synced data. When you sign in and whenever the app syncs, data may be sent over the internet to cloud servers operated by Supabase outside your country.",
          "Google LLC and Apple Inc. provide Google sign-in and Sign in with Apple.",
          "RevenueCat Inc., Apple Inc. and Google LLC process and verify in-app purchases.",
          "We do not sell your personal information or share it for any other purpose. To avoid the transfer, use guest mode without signing in; syncing is then unavailable.",
        ],
      },
      {
        heading: "4. Retention and deletion",
        body: [
          "Your account and synced data are kept until you delete your account. Settings > Account > Delete account permanently deletes your account and synced data from our server right away, along with that account's data on the device.",
          "Purchase records may be kept by Apple, Google and RevenueCat as their policies and the law require. Guest data is removed when you delete the app.",
        ],
      },
      {
        heading: "5. Your rights",
        body: [
          "You can view, edit and delete your data in the app at any time, and stop processing by deleting your account. Send other requests to the contact below.",
          "Children under 14 should not create an account without a parent's consent.",
        ],
      },
      {
        heading: "6. Security",
        body: [
          "Traffic to the server is encrypted with HTTPS, and row-level security lets only you read and write your account's data.",
        ],
      },
      {
        heading: "7. Contact and changes",
        body: [
          `Privacy officer: Privacy contact · ${contact}`,
          "We will announce changes to this policy in the app with a new effective date.",
        ],
      },
    ],
  };
}
