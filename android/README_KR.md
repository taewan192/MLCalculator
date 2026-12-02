# MLCalculator Android

- 앱 이름: MLCalculator
- 패키지: com.arcana.mlcalculator
- 버전: 1.2.5 (versionCode 16)
- 최소 Android: 8.0 (API 26)
- 대상 Android: 16 (API 36)

## 앱 기능
플레이어 스텟, 도시 계산기, 예상 모집, 백분률 계산기, 인도네시아어를 포함한 10개 언어, 다크/화이트 모드를 지원합니다.
플레이어 스텟의 스킬분할 모드에서는 공격 스킬 포인트를 직접 입력할 수 있습니다. 설정의 앱 사용 방법에서 입력 위치와 예시를 확인할 수 있습니다.
계산에 실패하면 잘못된 입력칸과 앱 사용 방법을 안내하는 경고창이 표시됩니다. 확인을 누르면 해당 입력칸으로 돌아갑니다.
플레이어 스텟과 예상 모집에서 `다이아 & 레전드`·`플&골&실` 그룹을 선택할 수 있습니다.
화면과 계산 코드는 앱 내부에 포함되며, 입력값과 설정은 기기에 저장됩니다. 앱을 열 때는 업데이트 기준을 확인할 인터넷 연결이 필요합니다.
업데이트를 확인하는 동안 파란 화면 가운데 앱 아이콘을 표시합니다.

## 빌드
JDK 17 또는 21, Android SDK 36, Build Tools 36.0.0을 준비하세요.
`local.properties`에 SDK 위치를 지정하거나 ANDROID_HOME을 설정하세요.

기존 웹 파일은 app/src/main/assets/www에 포함되어 있습니다.
웹 화면을 수정한 경우 web 폴더에서 pnpm install 후 pnpm build를 실행하세요.
Android 소스 루트에서 gradlew.bat bundleRelease lintRelease를 실행하세요.

릴리스 서명에는 별도로 제공한 MLCalculator_Signing_Backup.zip의 upload-key.jks와 signing.properties를 이 소스 루트에 복원해야 합니다.
서명키는 소스 ZIP에는 포함하지 않았습니다.

## 업데이트
기존 applicationId와 업로드 서명키를 유지하고, 새 버전마다 versionCode를 증가시키세요.

업데이트 기준은 [android-update.json](https://github.com/taewan192/MLCalculator/blob/android-update-policy/android-update.json)에서 관리합니다. Android 1.2.4부터 앱 실행과 복귀 시 이 파일을 확인합니다. 네트워크 요청에는 계산기 입력값과 앱 설정을 담지 않습니다.

| 설정 | 동작 |
| --- | --- |
| `latestVersionCode` | 설치된 코드보다 높으면 출시 안내와 Google Play로 이동하는 버튼을 보여줍니다. |
| `minimumVersionCode` | 설치된 코드보다 높으면 업데이트하기 전까지 계산기를 잠급니다. |

새 버전이 Google Play에서 실제로 설치 가능한 상태가 된 뒤 최신 코드를 바꾸세요. 예를 들어 코드 16을 권장하려면 최신을 16, 최소를 15로 둡니다. 필수 업데이트로 전환할 때는 최소도 16으로 올립니다. 최소 코드는 최신 코드 이하의 양의 정수여야 합니다. 기준을 내려받지 못한 경우 앱은 계산기를 잠근 채 재시도 버튼을 제공합니다. 이 기능은 코드 15 이전에 배포된 앱에 소급 적용되지 않습니다.

## Google Play 제출
`bundleRelease`로 생성한 `app/build/outputs/bundle/release/app-release.aab`를 Play Console의 릴리스 화면에 업로드하세요.
스토어 설명, 스크린샷, 개인정보처리방침, 데이터 보안 및 콘텐츠 등급 응답, 테스트/심사 절차는 Play Console에서 별도로 작성해야 합니다.
AAB 생성 및 서명 검증은 Google Play 심사 승인과 별개입니다.

## 검증 범위
기존 Python 계산식과 200개 사례 비교를 통과했습니다.
Android 릴리스 빌드, lint, bundletool 구조 검사와 기존 업로드 서명을 확인했습니다.
Android 에뮬레이터에서 업데이트 안내와 필수 업데이트, 연결 실패, 파란 시작 화면에서 계산기로 전환되는 동작을 확인했습니다.

## 참고
- https://developer.android.com/google/play/requirements/target-sdk
- https://developer.android.com/develop/ui/views/layout/webapps/load-local-content
