
import React from 'react'
import { signOutAction } from '../actions'
import { Button } from '@/components/ui/button'

const LogoutButton = () => {
  return (
    <form action={signOutAction}>
        <Button type="submit" variant="destructive">
            Logout
        </Button>
    </form>
  )
}

export default LogoutButton