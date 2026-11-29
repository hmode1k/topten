type AccountControlProps = {
  avatarUrl?: string
}

function AccountControl({ avatarUrl }: AccountControlProps) {
  if (avatarUrl) {
    return (
      <button className="account-control account-control--profile" type="button" aria-label="الملف الشخصي">
        <img src={avatarUrl} alt="" />
      </button>
    )
  }

  return (
    <button className="account-control" type="button" aria-label="تسجيل الدخول">
      <img src="/assets/login-button.png" alt="" />
    </button>
  )
}

export default AccountControl
