type AccountControlProps = {
  avatarUrl?: string
}

function AccountControl({ avatarUrl }: AccountControlProps) {
  if (avatarUrl) {
    return (
      <div className="account-control account-control--profile" aria-label="الملف الشخصي">
        <img src={avatarUrl} alt="" />
      </div>
    )
  }

  return (
    <div className="account-control account-control--placeholder" aria-hidden="true">
      <span aria-hidden="true" />
    </div>
  )
}

export default AccountControl
