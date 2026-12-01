import useToast from '@/src/stores/toast';
import { API_BASE_URL } from '@/src/utils/serverUrl'
import styles from './Home.module.css'
import Button from '@/src/components/shared/Button/Button';
import { useEffect, useState } from 'react';

export default function Home() {

    const toast = useToast().add
    const [isLogin, setIsLogin] = useState(false)
    const [isAdmin, setIsAdmin] = useState(false)

    useEffect(() => {
        async function checkUserRole() {
            try {
                const response = await fetch(API_BASE_URL + "/user", {
                    credentials: "include"
                })
                if (response.status === 401) {
                    setIsLogin(false)
                    setIsAdmin(false)
                    return
                }
                if (!response.ok) {
                    toast(await response.text(), "error")
                    return
                }
                const user = await response.json()
                setIsLogin(true)
                setIsAdmin(user.role === "admin")
            } catch {
                toast("Не удалось проверить роль пользователя.", "error")
            }
        }

        void checkUserRole()
    }, [toast])

    return (
        <div className={styles.main}>
            <div className={styles.menu}>
                <p className={styles.menu__title}>Split21</p>
                <Button to="/game/ai">Играть с ИИ</Button>
                <Button to="/game/pvp">Играть онлайн</Button>
                <Button to="/leader-board">Зал славы</Button>
                <Button to="/rules">Правила</Button>
                {isLogin && <Button to="history">История игр</Button>}
                {isAdmin && <Button to="/admin">Панель администратора</Button>}
                {!isLogin && <Button to="/register">Войти</Button>}
            </div>
        </div>



    )
}