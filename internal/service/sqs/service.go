package sqs

import (
	"context"
	"fmt"
	"io"
	"os"

	"github.com/sivchari/kumo/internal/service"
)

const defaultBaseURL = "http://localhost:4566"

// Compile-time check that Service implements io.Closer and Inspector.
var (
	_ io.Closer         = (*Service)(nil)
	_ service.Inspector = (*Service)(nil)
)

func init() {
	var opts []Option
	if dir := os.Getenv("KUMO_DATA_DIR"); dir != "" {
		opts = append(opts, WithDataDir(dir))
	}

	service.Register(New(NewMemoryStorage(defaultBaseURL, opts...), defaultBaseURL))
}

// Service implements the SQS service.
type Service struct {
	storage Storage
	baseURL string
}

// New creates a new SQS service.
func New(storage Storage, baseURL string) *Service {
	return &Service{
		storage: storage,
		baseURL: baseURL,
	}
}

// Name returns the service name.
func (s *Service) Name() string {
	return "sqs"
}

// RegisterRoutes registers the SQS routes.
// Note: SQS uses AWS JSON 1.0 protocol via the JSONProtocolService interface,
// so no direct routes are registered here.
func (s *Service) RegisterRoutes(_ service.Router) {
	// No routes to register - SQS uses JSON protocol dispatcher
}

// TargetPrefix returns the X-Amz-Target header prefix for SQS.
func (s *Service) TargetPrefix() string {
	return "AmazonSQS"
}

// JSONProtocol is a marker method that indicates SQS uses AWS JSON 1.0 protocol.
func (s *Service) JSONProtocol() {}

// Close saves the storage state if persistence is enabled.
func (s *Service) Close() error {
	if c, ok := s.storage.(io.Closer); ok {
		if err := c.Close(); err != nil {
			return fmt.Errorf("failed to close storage: %w", err)
		}
	}

	return nil
}

// Inspect returns the internal state of SQS for the dashboard.
func (s *Service) Inspect(ctx context.Context) (any, error) {
	queueURLs, err := s.storage.ListQueues(ctx, "")
	if err != nil {
		return nil, err
	}

	type MessageSummary struct {
		MessageID         string `json:"messageId"`
		Body              string `json:"body"`
		ReceiptHandle     string `json:"receiptHandle,omitempty"`
		SentTimestamp     string `json:"sentTimestamp"`
		VisibleAt         string `json:"visibleAt"`
		ReceiveCount      int    `json:"receiveCount"`
		MessageGroupID    string `json:"messageGroupId,omitempty"`
		SequenceNumber    string `json:"sequenceNumber,omitempty"`
		DeduplicationID   string `json:"deduplicationId,omitempty"`
		MD5OfBody         string `json:"md5OfBody,omitempty"`
		ApproxReceiveText string `json:"approximateReceiveCount,omitempty"`
	}

	type QueueSummaryWithMessages struct {
		Name             string            `json:"name"`
		URL              string            `json:"url"`
		Attributes       map[string]string `json:"attributes"`
		VisibleMessages  []MessageSummary  `json:"visibleMessages"`
		InflightMessages []MessageSummary  `json:"inflightMessages"`
	}

	var summary []QueueSummaryWithMessages
	for _, qURL := range queueURLs {
		q, err := s.storage.GetQueue(ctx, qURL)
		if err != nil {
			continue
		}
		attrs, err := s.storage.GetQueueAttributes(ctx, qURL, []string{"All"})
		if err != nil {
			attrs = map[string]string{}
		}

		visible, inflight, err := s.storage.SnapshotQueueMessages(ctx, qURL)
		if err != nil {
			visible = []*Message{}
			inflight = []*Message{}
		}

		toSummary := func(msgs []*Message) []MessageSummary {
			result := make([]MessageSummary, 0, len(msgs))
			for _, m := range msgs {
				result = append(result, MessageSummary{
					MessageID:         m.MessageID,
					Body:              m.Body,
					ReceiptHandle:     m.ReceiptHandle,
					SentTimestamp:     m.SentTimestamp.Format("2006-01-02T15:04:05.000Z"),
					VisibleAt:         m.VisibleAt.Format("2006-01-02T15:04:05.000Z"),
					ReceiveCount:      m.ReceiveCount,
					MessageGroupID:    m.MessageGroupID,
					SequenceNumber:    m.SequenceNumber,
					DeduplicationID:   m.MessageDeduplicationID,
					MD5OfBody:         m.MD5OfBody,
					ApproxReceiveText: m.Attributes["ApproximateReceiveCount"],
				})
			}

			return result
		}

		summary = append(summary, QueueSummaryWithMessages{
			Name:             q.Name,
			URL:              q.URL,
			Attributes:       attrs,
			VisibleMessages:  toSummary(visible),
			InflightMessages: toSummary(inflight),
		})
	}

	return map[string]any{
		"queues": summary,
	}, nil
}
