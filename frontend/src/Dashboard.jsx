
import {Card, CardDescription, CardHeader, CardTitle} from "@/components/ui/card.jsx";
import AttendanceTodayCard from "@/AttendanceTodayCard.jsx";

function Dashboard({ user }) {
    return (
        <div className="flex flex-col gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Dashboard</CardTitle>
                    <CardDescription>
                        Selamat datang, {user.username} ({user.role})
                    </CardDescription>
                </CardHeader>
            </Card>
            <AttendanceTodayCard user={user} />
        </div>
    );
}

export default Dashboard;