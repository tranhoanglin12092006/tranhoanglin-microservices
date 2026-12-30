package com.example.order_service.scheduler;

import com.example.order_service.config.OrderConstants;
import com.example.order_service.dto.OrderNotificationEvent;
import com.example.order_service.entity.Order;
import com.example.order_service.messaging.OrderNotificationProducer;
import com.example.order_service.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
public class OrderScheduler {

    private static final Logger log = LoggerFactory.getLogger(OrderScheduler.class);

    private final OrderRepository orderRepository;
    private final OrderNotificationProducer notificationProducer;

    public OrderScheduler(OrderRepository orderRepository, OrderNotificationProducer notificationProducer) {
        this.orderRepository = orderRepository;
        this.notificationProducer = notificationProducer;
    }

    /**
     * Tác vụ định kỳ mỗi 1 giờ: kiểm tra đơn hàng PENDING và gửi nhắc nhở qua RabbitMQ.
     */
    @Scheduled(fixedDelay = 3600000, initialDelay = 300000)
    public void remindPendingOrders() {
        long pendingCount = orderRepository.countByStatusIgnoreCase(OrderConstants.STATUS_PENDING);
        if (pendingCount == 0) {
            return;
        }

        Optional<Order> oldestPending = orderRepository.findFirstByStatusIgnoreCaseOrderByCreatedAtAsc(OrderConstants.STATUS_PENDING);
        if (oldestPending.isEmpty()) {
            return;
        }

        Order order = oldestPending.get();
        log.info("Scheduler: Phát hiện {} đơn hàng đang ở trạng thái PENDING (đơn cũ nhất #{})", pendingCount, order.getId());

        notificationProducer.sendOrderNotification(new OrderNotificationEvent(
                order.getCustomerId(),
                order.getId(),
                OrderConstants.NOTIF_TYPE_ORDER_STATUS,
                OrderConstants.NOTIF_CHANNEL_IN_APP,
                "Nhắc xử lý đơn hàng chờ (" + pendingCount + " đơn)",
                "Hiện có " + pendingCount + " đơn hàng đang chờ xác nhận, đơn cũ nhất là #" + order.getId() + "."
        ));
    }
}
